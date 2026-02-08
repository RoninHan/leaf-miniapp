import request from '~/api/request';
import config from '~/config';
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
            console.log('genPersonalInfo response:', res);
            const personalInfo = res.data;  // request 已经返回 res.data
            console.log('personalInfo data:', personalInfo);
            this.setData({ personalInfo }, () => {
                console.log('personalInfo set to:', this.data.personalInfo);
            });
        }).catch((err) => {
            console.error('Failed to get personal info:', err);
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