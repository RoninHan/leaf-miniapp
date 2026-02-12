import Message from 'tdesign-miniprogram/message/index';
import request from '~/api/request';


// 获取应用实例
// const app = getApp()

Page({
  data: {
    enable: false,
    swiperList: [],
    cardInfo: [],
    isPublisher: false,
    // 发布
    motto: 'Hello World',
    userInfo: {},
    hasUserInfo: false,
    canIUse: wx.canIUse('button.open-type.getUserInfo'),
    canIUseGetUserProfile: false,
    canIUseOpenData: wx.canIUse('open-data.type.userAvatarUrl') && wx.canIUse('open-data.type.userNickName'), // 如需尝试获取用户信息可改为false
    page:1
  },
  // 生命周期
  async onReady() {
    const app = getApp();
    if (app.loginPromise) await app.loginPromise;

    const [cardRes, personalRes] = await Promise.all([
      request('/api/block').then((res) => res.data),
      request('/api/genPersonalInfo').then((res) => res.data).catch(() => null),
    ]);
    console.log(cardRes)
    this.setData({
      cardInfo: cardRes.rows,
      focusCardInfo: cardRes.rows.slice(0, 3),
      isPublisher: !!(personalRes && personalRes.is_publisher),
    });
  },
  onLoad(option) {
    if (wx.getUserProfile) {
      this.setData({
        canIUseGetUserProfile: true,
      });
    }
    if (option.oper) {
      let content = '';
      if (option.oper === 'release') {
        content = '发布成功';
      } else if (option.oper === 'save') {
        content = '保存成功';
      }
      this.showOperMsg(content);
    }
  },
  onRefresh() {
    this.refresh();
  },
  onLoadMore(){
      console.log(2)
    let that = this
    let page = this.data.page + 1
    const app = getApp();
    (async ()=>{
      if (app.loginPromise) await app.loginPromise;
      request(`/api/block?page=${page}`).then((res)=>{
        that.setData({
            cardInfo:[...that.data.cardInfo,...res.data.rows],
            page:page
        })
      })
    })();
  },
  async refresh() {
    this.setData({
      enable: true,
    });
    const app = getApp();
    if (app.loginPromise) await app.loginPromise;

    const [cardRes] = await Promise.all([
      request('/api/block').then((res) => res.data),
    ]);

    setTimeout(() => {
      this.setData({
        enable: false,
        cardInfo: cardRes.rows,
      });
    }, 1500);
  },
  showOperMsg(content) {
    Message.success({
      context: this,
      offset: [120, 32],
      duration: 4000,
      content,
    });
  },
  goRelease() {
    wx.navigateTo({
      url: '/pages/release/index',
    });
  },
});
