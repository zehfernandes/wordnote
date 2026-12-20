Pod::Spec.new do |s|
  s.name           = 'Translate'
  s.version        = '1.0.0'
  s.summary        = 'Offline translation with Apple Translation framework'
  s.author         = ''
  s.homepage       = 'https://github.com/zehfernandes/wordnote'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # Translation is iOS 18+: weak link so the app still launches on older iOS
  s.weak_frameworks = 'Translation', '_Translation_SwiftUI'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
