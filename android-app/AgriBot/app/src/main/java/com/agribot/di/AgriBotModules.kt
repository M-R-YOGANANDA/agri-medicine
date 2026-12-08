package com.agribot.di

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.preferencesDataStore
import com.agribot.BuildConfig
import com.agribot.core.constants.AgriBotConstants
import com.agribot.core.network.AndroidConnectivityObserver
import com.agribot.core.network.AuthInterceptor
import com.agribot.core.network.ConnectivityObserver
import com.agribot.core.network.DynamicBaseUrlInterceptor
import com.agribot.core.network.SafeNetworkLogger
import com.agribot.core.network.ServerEndpointManager
import com.agribot.core.network.TokenAuthenticator
import com.agribot.core.security.KeystoreSecretCipher
import com.agribot.core.security.SecretCipher
import com.agribot.data.api.AgriBotApiService
import com.agribot.voice.AndroidTextToSpeechManager
import com.agribot.voice.SpeechSynthesizer
import dagger.Binds
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.util.concurrent.TimeUnit
import javax.inject.Named
import javax.inject.Singleton

private val Context.agriBotDataStore: DataStore<Preferences> by preferencesDataStore(
    name = AgriBotConstants.DATASTORE_NAME
)

@Module
@InstallIn(SingletonComponent::class)
object AppProvideModule {

    @Provides
    @Singleton
    fun provideJson(): Json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        isLenient = true
    }

    @Provides
    @Singleton
    fun provideDataStore(
        @ApplicationContext context: Context,
    ): DataStore<Preferences> = context.agriBotDataStore

    @Provides
    @Singleton
    @Named("refreshClient")
    fun provideRefreshOkHttpClient(
        dynamicBaseUrlInterceptor: DynamicBaseUrlInterceptor,
    ): OkHttpClient {
        val builder = OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(20, TimeUnit.SECONDS)
            .writeTimeout(20, TimeUnit.SECONDS)
            .addInterceptor(dynamicBaseUrlInterceptor)
        if (BuildConfig.DEBUG) {
            builder.addInterceptor(SafeNetworkLogger.createOkHttpLogger())
        }
        return builder.build()
    }

    @Provides
    @Singleton
    @Named("refreshApi")
    fun provideRefreshApiService(
        @Named("refreshClient") okHttpClient: OkHttpClient,
        json: Json,
    ): AgriBotApiService {
        return Retrofit.Builder()
            .baseUrl(ServerEndpointManager.PLACEHOLDER_RETROFIT_BASE_URL)
            .client(okHttpClient)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
            .create(AgriBotApiService::class.java)
    }

    @Provides
    @Singleton
    fun provideMainOkHttpClient(
        dynamicBaseUrlInterceptor: DynamicBaseUrlInterceptor,
        authInterceptor: AuthInterceptor,
        tokenAuthenticator: TokenAuthenticator,
    ): OkHttpClient {
        val builder = OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(25, TimeUnit.SECONDS)
            .writeTimeout(25, TimeUnit.SECONDS)
            .addInterceptor(dynamicBaseUrlInterceptor)
            .addInterceptor(authInterceptor)
            .authenticator(tokenAuthenticator)
        if (BuildConfig.DEBUG) {
            builder.addInterceptor(SafeNetworkLogger.createOkHttpLogger())
        }
        return builder.build()
    }

    @Provides
    @Singleton
    fun provideAgriBotApiService(
        okHttpClient: OkHttpClient,
        json: Json,
    ): AgriBotApiService {
        return Retrofit.Builder()
            .baseUrl(ServerEndpointManager.PLACEHOLDER_RETROFIT_BASE_URL)
            .client(okHttpClient)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
            .create(AgriBotApiService::class.java)
    }
}

@Module
@InstallIn(SingletonComponent::class)
abstract class AppBindModule {

    @Binds
    @Singleton
    abstract fun bindSecretCipher(impl: KeystoreSecretCipher): SecretCipher

    @Binds
    @Singleton
    abstract fun bindConnectivityObserver(impl: AndroidConnectivityObserver): ConnectivityObserver

    @Binds
    @Singleton
    abstract fun bindSpeechSynthesizer(impl: AndroidTextToSpeechManager): SpeechSynthesizer
}
