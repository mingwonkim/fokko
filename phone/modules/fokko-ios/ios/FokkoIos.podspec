Pod::Spec.new do |s|
  s.name           = 'FokkoIos'
  s.version        = '0.1.0'
  s.summary        = 'Fokko: DeviceActivityReport 를 앱 안에 띄우는 화면'
  s.description    = s.summary
  s.license        = 'MIT'
  s.author         = 'fokko'
  s.homepage       = 'https://github.com/mingwonkim/fokko'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'SwiftUI', 'DeviceActivity', 'ActivityKit', 'AVFoundation'
  s.source_files   = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
end
