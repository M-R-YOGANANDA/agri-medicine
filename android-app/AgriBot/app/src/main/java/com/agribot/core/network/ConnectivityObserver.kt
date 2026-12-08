package com.agribot.core.network

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import javax.inject.Inject
import javax.inject.Singleton

sealed interface NetworkChangeEvent {
    data class Available(val networkHandle: Long, val isWifiOrLan: Boolean) : NetworkChangeEvent
    data object Disconnected : NetworkChangeEvent
}

interface ConnectivityObserver {
    val isOnlineFlow: Flow<Boolean>
    val networkChangeEvents: Flow<NetworkChangeEvent>
    fun isCurrentlyOnline(): Boolean
    fun isOnWifiOrEthernet(): Boolean
}

@Singleton
class AndroidConnectivityObserver @Inject constructor(
    @ApplicationContext private val context: Context,
) : ConnectivityObserver {

    private val connectivityManager =
        context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager

    private fun hasUsableTransport(caps: NetworkCapabilities?): Boolean {
        if (caps == null) return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) ||
            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
            caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
    }

    override fun isCurrentlyOnline(): Boolean {
        val active = connectivityManager.activeNetwork
        if (active != null && hasUsableTransport(connectivityManager.getNetworkCapabilities(active))) {
            return true
        }
        // Fallback: support Wi-Fi/Ethernet local hotspots without upstream internet
        @Suppress("DEPRECATION")
        return connectivityManager.allNetworks.any { network ->
            val caps = connectivityManager.getNetworkCapabilities(network)
            caps != null && (
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                    caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                )
        }
    }

    override fun isOnWifiOrEthernet(): Boolean {
        val active = connectivityManager.activeNetwork
        val activeCaps = active?.let { connectivityManager.getNetworkCapabilities(it) }
        if (activeCaps != null && (
                activeCaps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                    activeCaps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                )
        ) {
            return true
        }
        @Suppress("DEPRECATION")
        return connectivityManager.allNetworks.any { network ->
            val caps = connectivityManager.getNetworkCapabilities(network)
            caps != null && (
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                    caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                )
        }
    }

    override val isOnlineFlow: Flow<Boolean> = callbackFlow {
        trySend(isCurrentlyOnline())

        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                trySend(true)
            }

            override fun onLost(network: Network) {
                trySend(isCurrentlyOnline())
            }

            override fun onCapabilitiesChanged(
                network: Network,
                networkCapabilities: NetworkCapabilities,
            ) {
                trySend(hasUsableTransport(networkCapabilities) || isCurrentlyOnline())
            }
        }

        val request = NetworkRequest.Builder()
            .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
            .addTransportType(NetworkCapabilities.TRANSPORT_ETHERNET)
            .addTransportType(NetworkCapabilities.TRANSPORT_CELLULAR)
            .build()

        runCatching {
            connectivityManager.registerNetworkCallback(request, callback)
        }

        awaitClose {
            runCatching { connectivityManager.unregisterNetworkCallback(callback) }
        }
    }.distinctUntilChanged()

    override val networkChangeEvents: Flow<NetworkChangeEvent> = callbackFlow {
        val active = connectivityManager.activeNetwork
        if (active != null && isCurrentlyOnline()) {
            trySend(NetworkChangeEvent.Available(active.networkHandle, isOnWifiOrEthernet()))
        } else {
            trySend(NetworkChangeEvent.Disconnected)
        }

        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                val caps = connectivityManager.getNetworkCapabilities(network)
                val isLan = caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true ||
                    caps?.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) == true
                trySend(NetworkChangeEvent.Available(network.networkHandle, isLan))
            }

            override fun onLost(network: Network) {
                val nowActive = connectivityManager.activeNetwork
                if (nowActive != null && isCurrentlyOnline()) {
                    trySend(NetworkChangeEvent.Available(nowActive.networkHandle, isOnWifiOrEthernet()))
                } else {
                    @Suppress("DEPRECATION")
                    val fallbackLan = connectivityManager.allNetworks.firstOrNull { candidate ->
                        val caps = connectivityManager.getNetworkCapabilities(candidate)
                        caps != null && (
                            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                                caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                            )
                    }
                    if (fallbackLan != null) {
                        trySend(NetworkChangeEvent.Available(fallbackLan.networkHandle, true))
                    } else {
                        trySend(NetworkChangeEvent.Disconnected)
                    }
                }
            }

            override fun onCapabilitiesChanged(
                network: Network,
                networkCapabilities: NetworkCapabilities,
            ) {
                val isLan = networkCapabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) ||
                    networkCapabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
                trySend(NetworkChangeEvent.Available(network.networkHandle, isLan))
            }
        }

        val request = NetworkRequest.Builder()
            .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
            .addTransportType(NetworkCapabilities.TRANSPORT_ETHERNET)
            .addTransportType(NetworkCapabilities.TRANSPORT_CELLULAR)
            .build()

        runCatching {
            connectivityManager.registerNetworkCallback(request, callback)
        }

        awaitClose {
            runCatching { connectivityManager.unregisterNetworkCallback(callback) }
        }
    }.distinctUntilChanged()
}
