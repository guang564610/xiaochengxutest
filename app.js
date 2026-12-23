const { ENV_ID } = require('./config')

App({
  onLaunch() {
    if (!wx.cloud) {
      console.error('当前基础库过低，无法使用云开发能力，请升级微信基础库至 3.17.4 及以上')
      return
    }
    // ENV_ID 留空时使用小程序默认的云开发环境
    wx.cloud.init(ENV_ID ? { env: ENV_ID, traceUser: true } : { traceUser: true })
  },
})
