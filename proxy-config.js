const { once } = require('events')

let devProxy

module.exports = {
  '/geonetwork': {
    target: 'http://localhost:8080',
    secure: true,
    changeOrigin: true,
    cookiePathRewrite: {
      '/geonetwork': '/',
    },
  },
  // this provides a parameter-based proxy to easily work around CORS issues
  // use with: /dev-proxy?http://where_to_proxy.com/bla?abc
  '/dev-proxy': {
    secure: false,
    ignorePath: true,
    changeOrigin: true,
    configure: (proxy) => (devProxy = proxy),
    bypass: async (req, res) => {
      const target = req.url.slice(req.url.indexOf('?') + 1)
      devProxy.web(req, res, { target: decodeURIComponent(target) })
      await once(res, 'close')
      return req.url
    },
  },
}
