package com.agribot.ui.login

import androidx.appcompat.app.AppCompatDelegate
import androidx.core.os.LocaleListCompat
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.agribot.BuildConfig
import com.agribot.core.network.ApiErrorKind
import com.agribot.core.network.BackendConnectionCoordinator
import com.agribot.core.network.ServerConnectionState
import com.agribot.data.repository.AuthRepository
import com.agribot.data.repository.LoginOutcome
import com.agribot.domain.model.AppLanguage
import com.agribot.voice.LanguageManager
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

data class LoginUiState(
    val username: String = "",
    val password: String = "",
    val selectedLanguage: AppLanguage = AppLanguage.KANNADA,
    val isLoading: Boolean = false,
    val errorKind: LoginErrorType? = null,
    val diagnosticDetail: String? = null,
    val connectionState: ServerConnectionState = ServerConnectionState.SearchingForServer,
    val savedManualUrl: String? = null,
)

enum class LoginErrorType {
    EMPTY_FIELDS,
    INVALID_CREDENTIALS,
    INACTIVE_ACCOUNT,
    PERMISSION_DENIED,
    BAD_REQUEST,
    ENDPOINT_NOT_FOUND,
    VALIDATION_FAILED,
    BACKEND_ERROR,
    JSON_PARSING_ERROR,
    REQUEST_TIMEOUT,
    NETWORK_OFFLINE,
    BACKEND_UNAVAILABLE,
}

@HiltViewModel
class LoginViewModel @Inject constructor(
    private val authRepository: AuthRepository,
    private val languageManager: LanguageManager,
    private val connectionCoordinator: BackendConnectionCoordinator,
) : ViewModel() {

    private val _uiState = MutableStateFlow(LoginUiState())
    val uiState: StateFlow<LoginUiState> = _uiState.asStateFlow()

    init {
        viewModelScope.launch {
            val saved = languageManager.getSelectedLanguage()
            _uiState.update { it.copy(selectedLanguage = saved) }
        }
        viewModelScope.launch {
            connectionCoordinator.connectionState.collect { connState ->
                _uiState.update { it.copy(connectionState = connState) }
            }
        }
        viewModelScope.launch {
            connectionCoordinator.manualServerUrlFlow.collect { savedUrl ->
                _uiState.update { it.copy(savedManualUrl = savedUrl) }
            }
        }
    }

    fun retryDiscovery() {
        connectionCoordinator.triggerManualRetry()
    }

    fun applyManualServerUrl(rawUrl: String) {
        viewModelScope.launch {
            connectionCoordinator.saveManualFallbackAndConnect(rawUrl)
        }
    }

    fun onUsernameChange(value: String) {
        _uiState.update { it.copy(username = value, errorKind = null, diagnosticDetail = null) }
    }

    fun onPasswordChange(value: String) {
        _uiState.update { it.copy(password = value, errorKind = null, diagnosticDetail = null) }
    }

    fun onSelectLanguage(language: AppLanguage) {
        _uiState.update { it.copy(selectedLanguage = language, errorKind = null, diagnosticDetail = null) }
        viewModelScope.launch {
            languageManager.setSelectedLanguage(language)
            AppCompatDelegate.setApplicationLocales(
                LocaleListCompat.forLanguageTags(language.bcp47Tag)
            )
        }
    }

    fun submitLogin() {
        val current = _uiState.value
        if (current.isLoading) return
        if (current.username.isBlank() || current.password.isBlank()) {
            _uiState.update { it.copy(errorKind = LoginErrorType.EMPTY_FIELDS, diagnosticDetail = null) }
            return
        }

        _uiState.update { it.copy(isLoading = true, errorKind = null, diagnosticDetail = null) }
        viewModelScope.launch {
            when (val result = authRepository.login(
                username = current.username,
                password = current.password,
                language = current.selectedLanguage,
            )) {
                is LoginOutcome.Success -> {
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            password = "",
                            errorKind = null,
                            diagnosticDetail = null,
                        )
                    }
                }
                is LoginOutcome.Failure -> {
                    val mapped = when (result.error.kind) {
                        ApiErrorKind.HTTP_401_INVALID_CREDENTIALS -> LoginErrorType.INVALID_CREDENTIALS
                        ApiErrorKind.INACTIVE_ACCOUNT -> LoginErrorType.INACTIVE_ACCOUNT
                        ApiErrorKind.HTTP_403_PERMISSION_DENIED -> LoginErrorType.PERMISSION_DENIED
                        ApiErrorKind.HTTP_400_INVALID_REQUEST -> LoginErrorType.BAD_REQUEST
                        ApiErrorKind.HTTP_404_ENDPOINT_NOT_FOUND -> LoginErrorType.ENDPOINT_NOT_FOUND
                        ApiErrorKind.HTTP_422_VALIDATION_FAILED -> LoginErrorType.VALIDATION_FAILED
                        ApiErrorKind.HTTP_500_BACKEND_ERROR -> LoginErrorType.BACKEND_ERROR
                        ApiErrorKind.JSON_PARSING_ERROR -> LoginErrorType.JSON_PARSING_ERROR
                        ApiErrorKind.REQUEST_TIMEOUT -> LoginErrorType.REQUEST_TIMEOUT
                        ApiErrorKind.NETWORK_OFFLINE -> LoginErrorType.NETWORK_OFFLINE
                        ApiErrorKind.BACKEND_UNAVAILABLE,
                        ApiErrorKind.SESSION_EXPIRED,
                        ApiErrorKind.UNKNOWN -> LoginErrorType.BACKEND_UNAVAILABLE
                    }
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            errorKind = mapped,
                            diagnosticDetail = if (BuildConfig.DEBUG) result.error.diagnosticHint else null,
                        )
                    }
                }
            }
        }
    }
}
