# Keep AgriBot data classes and DTOs used by Kotlin Serialization & Retrofit
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt

-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class com.agribot.data.dto.**$$serializer { *; }
-keepclassmembers class com.agribot.data.dto.** {
    *** Companion;
}
-keep,includedescriptorclasses class com.agribot.domain.model.**$$serializer { *; }
-keepclassmembers class com.agribot.domain.model.** {
    *** Companion;
}

# Retrofit
-keepattributes Signature, Exceptions
-keepclassmembers,allowshrinking,allowobfuscation interface * {
    @retrofit2.http.* <methods>;
}
-dontwarn org.codehaus.mojo.animal_sniffer.IgnoreJRERequirement
