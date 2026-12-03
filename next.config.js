const withPWA = require('next-pwa')({
  dest: 'public', disable: process.env.NODE_ENV === 'development',
  cacheStartUrl: false, dynamicStartUrl: true, runtimeCaching: [],
  buildExcludes: [/app-build-manifest\.json$/],
})
module.exports = withPWA({ reactStrictMode: true })

