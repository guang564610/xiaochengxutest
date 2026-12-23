const {
  TEXT_MODELS,
  IMAGE_MODEL,
  IMAGE_SIZES,
  TEXT_QUICK_PROMPTS,
  IMAGE_QUICK_PROMPTS,
} = require('../../config')

const MIN_LIB_VERSION = '3.17.4'

function getErrorMessage(err) {
  const raw = (err && (err.errMsg || err.message)) || ''
  if (/EXCEED_CONCURRENT|429|concurrent/i.test(raw)) {
    return '当前请求过多（并发已满），请稍后重试'
  }
  if (/422|audit|sensitive|审核|违规/i.test(raw)) {
    return '内容未通过安全审核，请调整描述后重试'
  }
  return raw ? `生成失败：${raw}` : '生成失败，请稍后重试'
}

function checkAI() {
  if (!wx.cloud || !wx.cloud.extend || !wx.cloud.extend.AI) {
    wx.showModal({
      title: '基础库版本过低',
      content: `请将微信基础库升级到 ${MIN_LIB_VERSION} 及以上后重试`,
      showCancel: false,
    })
    return false
  }
  return true
}

Page({
  data: {
    mode: 'text',
    textModels: TEXT_MODELS,
    modelIndex: 0,
    textQuickPrompts: TEXT_QUICK_PROMPTS,
    textPrompt: '',
    textResult: '',
    textLoading: false,
    imageSizes: IMAGE_SIZES,
    imageSizeIndex: 0,
    imageQuickPrompts: IMAGE_QUICK_PROMPTS,
    imagePrompt: '',
    imageUrl: '',
    imageInfo: '',
    imageLoading: false,
    imageSaving: false,
    refImageUrl: '',
    refImagePreview: '',
  },

  switchMode(e) {
    const { mode } = e.currentTarget.dataset
    if (mode && mode !== this.data.mode) {
      this.setData({ mode })
    }
  },

  onTextInput(e) {
    this.setData({ textPrompt: e.detail.value })
  },

  onImageInput(e) {
    this.setData({ imagePrompt: e.detail.value })
  },

  onModelChange(e) {
    this.setData({ modelIndex: Number(e.detail.value) })
  },

  onSizeTap(e) {
    this.setData({ imageSizeIndex: Number(e.currentTarget.dataset.index) })
  },

  onQuickPrompt(e) {
    const { type, prompt } = e.currentTarget.dataset
    if (type === 'text') {
      this.setData({ textPrompt: prompt })
    } else {
      this.setData({ imagePrompt: prompt })
    }
  },

  // 文本生成：流式输出
  async generateText() {
    const prompt = this.data.textPrompt.trim()
    if (!prompt || this.data.textLoading) return
    if (!checkAI()) return

    const modelName = TEXT_MODELS[this.data.modelIndex].value
    this.setData({ textLoading: true, textResult: '' })

    try {
      const model = wx.cloud.extend.AI.createModel('cloudbase')
      const res = await model.streamText({
        data: {
          model: modelName,
          messages: [{ role: 'user', content: prompt }],
        },
      })

      let content = ''
      let lastUpdate = 0
      for await (const text of res.textStream) {
        content += text
        const now = Date.now()
        // 节流更新，避免每个片段都触发 setData
        if (now - lastUpdate > 80) {
          lastUpdate = now
          this.setData({ textResult: content })
        }
      }
      this.setData({ textResult: content || '模型没有返回内容，请重试' })
    } catch (err) {
      console.error('文本生成失败', err)
      wx.showToast({ title: getErrorMessage(err), icon: 'none', duration: 2500 })
    } finally {
      this.setData({ textLoading: false })
    }
  },

  copyResult() {
    if (!this.data.textResult) return
    wx.setClipboardData({ data: this.data.textResult })
  },

  clearText() {
    this.setData({ textPrompt: '', textResult: '' })
  },

  // 选择参考图：上传云存储后取临时链接作为图生图输入
  async chooseRefImage() {
    if (!wx.cloud) return
    try {
      const res = await wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sizeType: ['compressed'],
      })
      const tempFilePath = res.tempFiles[0].tempFilePath
      wx.showLoading({ title: '上传参考图…', mask: true })
      const match = tempFilePath.match(/\.(\w+)$/)
      const ext = match ? match[1] : 'jpg'
      const { fileID } = await wx.cloud.uploadFile({
        cloudPath: `ai-input/${Date.now()}.${ext}`,
        filePath: tempFilePath,
      })
      const { fileList } = await wx.cloud.getTempFileURL({ fileList: [fileID] })
      wx.hideLoading()
      this.setData({
        refImageUrl: fileList[0].tempFileURL,
        refImagePreview: tempFilePath,
      })
    } catch (err) {
      wx.hideLoading()
      if (!/cancel/i.test((err && err.errMsg) || '')) {
        wx.showToast({ title: '参考图上传失败', icon: 'none' })
      }
    }
  },

  removeRefImage() {
    this.setData({ refImageUrl: '', refImagePreview: '' })
  },

  // 图片生成：文生图 / 参考图生图
  async generateImage() {
    const prompt = this.data.imagePrompt.trim()
    if (!prompt || this.data.imageLoading) return
    if (!checkAI()) return

    const size = IMAGE_SIZES[this.data.imageSizeIndex].value
    this.setData({ imageLoading: true, imageUrl: '', imageInfo: '' })

    try {
      const content = [{ type: 'text', text: prompt }]
      if (this.data.refImageUrl) {
        content.push({ type: 'image_url', image_url: { url: this.data.refImageUrl } })
      }

      const model = wx.cloud.extend.AI.createModel({
        modelName: IMAGE_MODEL.name,
        modelPath: IMAGE_MODEL.path,
        extractPath: IMAGE_MODEL.extractPath,
      })
      const res = await model.generateText({
        model: IMAGE_MODEL.name,
        size,
        footnote: 'Лунный свет',
        messages: [{ role: 'user', content }],
      })

      if (res && res.error) {
        throw new Error(res.error.message || res.error.code || '生图失败')
      }
      const image =
        res &&
        res.choices &&
        res.choices[0] &&
        res.choices[0].delta &&
        res.choices[0].delta.image
      if (!image || !image.url) {
        throw new Error('未获取到图片结果，请重试')
      }
      this.setData({
        imageUrl: image.url,
        imageInfo: `${image.width} × ${image.height}`,
      })
    } catch (err) {
      console.error('生图失败', err)
      wx.showToast({ title: getErrorMessage(err), icon: 'none', duration: 2500 })
    } finally {
      this.setData({ imageLoading: false })
    }
  },

  previewImage() {
    if (!this.data.imageUrl) return
    wx.previewImage({ urls: [this.data.imageUrl], current: this.data.imageUrl })
  },

  // 下载生成的图片并保存到相册
  async saveImage() {
    const url = this.data.imageUrl
    if (!url || this.data.imageSaving) return
    // 开发者工具模拟器不支持保存到相册，改为复制图片链接
    if (wx.getDeviceInfo().platform === 'devtools') {
      wx.setClipboardData({
        data: url,
        success: () => {
          wx.showModal({
            title: '已复制图片链接',
            content: '模拟器无法直接保存到相册，请把链接粘贴到电脑浏览器打开，右键选择“图片另存为”。',
            showCancel: false,
          })
        },
      })
      return
    }
    this.setData({ imageSaving: true })
    wx.showLoading({ title: '保存中…', mask: true })
    try {
      const { tempFilePath } = await wx.downloadFile({ url })
      await wx.saveImageToPhotosAlbum({ filePath: tempFilePath })
      wx.hideLoading()
      wx.showToast({ title: '已保存到相册', icon: 'success' })
    } catch (err) {
      wx.hideLoading()
      const msg = (err && err.errMsg) || ''
      if (/auth|authorize|deny|权限/i.test(msg)) {
        const modal = await wx.showModal({
          title: '需要相册权限',
          content: '请在设置中允许“添加到相册”，才能保存图片',
          confirmText: '去设置',
        })
        if (modal.confirm) wx.openSetting()
      } else if (!/cancel/i.test(msg)) {
        wx.showToast({ title: '保存失败，请长按图片保存', icon: 'none' })
      }
    } finally {
      this.setData({ imageSaving: false })
    }
  },
})
