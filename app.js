// app.js
import config from './config';
import Mock from './mock/index';
import request from '~/api/request';
import createBus from './utils/eventBus';
import { connectSocket, fetchUnreadNum } from './mock/chat';

if (config.isMock) {
  Mock();
}

App({
  async onLaunch() {
    console.log('App Launch');
    const loginAsync = () =>
      new Promise((resolve, reject) => {
        wx.login({
          success: (res) => resolve(res),
          fail: (err) => reject(err),
        });
      });

    // Expose a promise on the App instance so pages can await login completion
    this.loginPromise = (async () => {
      try {
        const res = await loginAsync();
        if (res.code) {
          const data = await request('/api/login', 'post', { js_code: res.code });
          await wx.setStorageSync('access_token', data.data.token);
        } else {
          console.log('登录失败！' + (res.errMsg || 'no code'));
        }
      } catch (err) {
        console.error('login error', err);
      }
    })();

    const updateManager = wx.getUpdateManager();

    updateManager.onCheckForUpdate((res) => {
      // console.log(res.hasUpdate)
    });

    updateManager.onUpdateReady(() => {
      wx.showModal({
        title: '更新提示',
        content: '新版本已经准备好，是否重启应用？',
        success(res) {
          if (res.confirm) {
            updateManager.applyUpdate();
          }
        },
      });
    });

    this.getUnreadNum();
    this.connect();
  },
  globalData: {
    userInfo: null,
    unreadNum: 0, // 未读消息数量
    socket: null, // SocketTask 对象
  },

  /** 全局事件总线 */
  eventBus: createBus(),

  /** 初始化WebSocket */
  connect() {
    const socket = connectSocket();
    socket.onMessage((data) => {
      data = JSON.parse(data);
      if (data.type === 'message' && !data.data.message.read) this.setUnreadNum(this.globalData.unreadNum + 1);
    });
    this.globalData.socket = socket;
  },

  /** 获取未读消息数量 */
  getUnreadNum() {
    fetchUnreadNum().then(({ data }) => {
      this.globalData.unreadNum = data;
      this.eventBus.emit('unread-num-change', data);
    });
  },

  /** 设置未读消息数量 */
  setUnreadNum(unreadNum) {
    this.globalData.unreadNum = unreadNum;
    this.eventBus.emit('unread-num-change', unreadNum);
  },
});
