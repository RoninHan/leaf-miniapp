import request from '~/api/request';
import useToastBehavior from '~/behaviors/useToast';

Page({
    behaviors: [useToastBehavior],

    data: {
        isLoad: false,
        personalInfo: {},
        // 预留设置入口，后续需要时再补充
        settingList: [],
    },

    onLoad() {},

    async onShow() {
        const app = getApp();

        // 等待全局登录流程完成，确保 token 已写入本地
        if (app.loginPromise) {
            try {
                await app.loginPromise;
            } catch (err) {
                console.error('app loginPromise error', err);
            }
        }

        const token = wx.getStorageSync('access_token');

        if (token) {
            this.setData({ isLoad: true });
            this.init();
        } else {
            this.setData({ isLoad: false });
        }
    },

    init() {
        request('/api/genPersonalInfo').then((res) => {
            const userInfo = wx.getStorageSync('userInfo');
            const personalInfo = res.data;
            if (userInfo) {
                if (userInfo.avatarUrl) {
                    personalInfo.image = userInfo.avatarUrl;
                }
                if (userInfo.nickName) {
                    personalInfo.name = userInfo.nickName;
                }
            }
            this.setData({ personalInfo });
        });
    },

    async onLogin() {
        const that = this;
        wx.login({
            async success(res) {
                if (res.code) {
                    try {
                        const data = await request('/api/login', 'post', {
                            js_code: res.code,
                        });
                        await wx.setStorageSync('access_token', data.data.token);
                        that.setData({ isLoad: true });
                        that.init();
                    } catch (err) {
                        console.error('manual login error', err);
                        that.onShowToast('#t-toast', err.message || '登录失败，请稍后重试');
                    }
                } else {
                    console.log('登录失败！' + res.errMsg);
                    that.onShowToast('#t-toast', '登录失败，请稍后重试');
                }
            },
            fail(err) {
                console.error('wx.login 调用失败', err);
                that.onShowToast('#t-toast', '无法发起登录，请检查网络后重试');
            },
        });
    },

    onChooseAvatar(e) {
        const { avatarUrl } = e.detail;
        this.setData({
            'personalInfo.image': avatarUrl,
        });
        const userInfo = wx.getStorageSync('userInfo') || {};
        userInfo.avatarUrl = avatarUrl;
        wx.setStorageSync('userInfo', userInfo);
    },

    onInputNickname(e) {
        const { value } = e.detail;
        this.setData({
            'personalInfo.name': value,
        });
        const userInfo = wx.getStorageSync('userInfo') || {};
        userInfo.nickName = value;
        wx.setStorageSync('userInfo', userInfo);
    },

    onNavigateTo() {
        wx.navigateTo({
            url: `/pages/my/info-edit/index`
        });
    },

    onEleClick(e) {
        const {
            name,
            url
        } = e.currentTarget.dataset.data;
        if (url) return;
        this.onShowToast('#t-toast', name);
    },
});