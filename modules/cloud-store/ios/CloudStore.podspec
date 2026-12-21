Pod::Spec.new do |s|
  s.name           = 'CloudStore'
  s.version        = '1.0.0'
  s.summary        = 'iCloud key-value storage for Wordnote sync'
  s.author         = ''
  s.homepage       = 'https://www.wordnote.app'
  s.license        = 'MIT'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'
  s.dependency 'ExpoModulesCore'
  s.source_files = "**/*.{h,m,swift}"
end
