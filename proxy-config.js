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
    target: 'http://invalidhostname',
    secure: false,
    ignorePath: true,
    changeOrigin: true,
    // Vite has no "router" option, so the target is set on each request
    configure: (proxy) => {
      const web = proxy.web
      proxy.web = (req, res) => {
        try {
          const target = req.url.slice(req.url.indexOf('?') + 1)
          web(req, res, { target: decodeURIComponent(target) })
        } catch (error) {
          proxy.emit('error', error, req, res)
        }
      }
    },
  },
}
