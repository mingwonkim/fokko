Pod::Spec.new do |s|
  s.name           = 'FokkoSafariStatus'
  s.version        = '1.0.0'
  s.summary        = 'Fokko Safari extension status'
  s.author         = ''
  s.homepage       = 'https://looinlabs.com'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
