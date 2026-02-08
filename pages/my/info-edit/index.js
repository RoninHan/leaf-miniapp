import request from '~/api/request';
import config from '~/config';
import { areaList } from './areaData.js';

Page({
  data: {
    personInfo: {
      image: '',
      name: '',
      gender: 0,
      birth: '',
      address: [],
      introduction: '',
      photos: [],
    },
    genderOptions: [
      {
        label: '男',
        value: 0,
      },
      {
        label: '女',
        value: 1,
      },
      {
        label: '保密',
        value: 2,
      },
    ],
    birthVisible: false,
    birthStart: '1970-01-01',
    birthEnd: '2025-03-01',
    birthTime: 0,
    birthFilter: (type, options) => (type === 'year' ? options.sort((a, b) => b.value - a.value) : options),
    addressText: '',
    addressVisible: false,
    provinces: [],
    cities: [],

    gridConfig: {
      column: 3,
      width: 160,
      height: 160,
    },
  },

  async onLoad() {
    const app = getApp();
    if (app.loginPromise) {
      try {
        await app.loginPromise;
      } catch (err) {
        console.error('app loginPromise error in info-edit page', err);
      }
    }
    this.initAreaData();
    this.getPersonalInfo();
  },

  // 选择微信头像
  onChooseAvatar(e) {
    console.log('chooseAvatar event:', e);
    const { avatarUrl } = e.detail;
    
    if (!avatarUrl) {
      console.error('未获取到头像URL');
      wx.showToast({
        title: '获取头像失败',
        icon: 'none'
      });
      return;
    }
    
    console.log('获取到微信头像URL:', avatarUrl);
    
    // 直接使用微信头像URL
    this.setData({
      'personInfo.image': avatarUrl
    });
    
    wx.showToast({
      title: '头像已更新',
      icon: 'success'
    });
  },

  getPersonalInfo() {
    request('/api/genPersonalInfo').then((res) => {
      console.log('getPersonalInfo full response:', res);
      const data = res.data;  // request 已经返回 res.data，不需要 res.data.data
      console.log('Extracted data:', data);
      
      if (!data) {
        console.error('No data returned from API');
        return;
      }
      
      // 直接使用后端返回的数据，只补充缺失的字段
      const personInfo = {
        image: data.image || '/static/avatar1.png',
        name: data.name || '',
        gender: data.gender !== undefined ? data.gender : 0,
        birth: data.birth || '',
        address: Array.isArray(data.address) ? data.address : [],
        introduction: data.introduction || data.brief || '',
        photos: Array.isArray(data.photos) ? data.photos : [],
      };
      
      console.log('Setting personInfo:', personInfo);
      
      this.setData({ personInfo }, () => {
        console.log('personInfo after setData:', this.data.personInfo);
        const { personInfo } = this.data;
        if (personInfo && personInfo.address && personInfo.address.length > 1) {
          const addressText = `${areaList.provinces[personInfo.address[0]]} ${areaList.cities[personInfo.address[1]]}`;
          console.log('Setting addressText:', addressText);
          this.setData({ addressText });
        }
      });
    }).catch(error => {
      console.error('Failed to get personal info:', error);
      wx.showToast({
        title: '获取个人信息失败',
        icon: 'error'
      });
    });
  },

  getAreaOptions(data, filter) {
    const res = Object.keys(data).map((key) => ({ value: key, label: data[key] }));
    return typeof filter === 'function' ? res.filter(filter) : res;
  },

  getCities(provinceValue) {
    return this.getAreaOptions(
      areaList.cities,
      (city) => `${city.value}`.slice(0, 2) === `${provinceValue}`.slice(0, 2),
    );
  },

  initAreaData() {
    const provinces = this.getAreaOptions(areaList.provinces);
    const cities = this.getCities(provinces[0].value);
    this.setData({ provinces, cities });
  },

  onAreaPick(e) {
    const { column, index } = e.detail;
    const { provinces } = this.data;

    // 更改省份则更新城市列表
    if (column === 0) {
      const cities = this.getCities(provinces[index].value);
      this.setData({ cities });
    }
  },

  showPicker(e) {
    const { mode } = e.currentTarget.dataset;
    this.setData({
      [`${mode}Visible`]: true,
    });
    if (mode === 'address') {
      const cities = this.getCities(this.data.personInfo.address[0]);
      this.setData({ cities });
    }
  },

  hidePicker(e) {
    const { mode } = e.currentTarget.dataset;
    this.setData({
      [`${mode}Visible`]: false,
    });
  },

  onPickerChange(e) {
    const { value, label } = e.detail;
    const { mode } = e.currentTarget.dataset;

    this.setData({
      [`personInfo.${mode}`]: value,
    });
    if (mode === 'address') {
      this.setData({
        addressText: label.join(' '),
      });
    }
  },

  personInfoFieldChange(field, e) {
    const { value } = e.detail;
    this.setData({
      [`personInfo.${field}`]: value,
    });
  },

  onNameInput(e) {
    const { value } = e.detail;
    this.setData({
      'personInfo.name': value,
    });
  },

  // 微信昵称审核事件
  onNicknameReview(e) {
    console.log('微信昵称审核:', e);
    const { pass, timeout } = e.detail;
    
    if (pass) {
      // 昵称审核通过，使用 e.detail.value 获取昵称
      const nickname = e.detail.value;
      console.log('获取到微信昵称:', nickname);
      
      if (nickname) {
        this.setData({
          'personInfo.name': nickname
        });
        wx.showToast({
          title: '已使用微信昵称',
          icon: 'success'
        });
      }
    } else if (timeout) {
      wx.showToast({
        title: '审核超时',
        icon: 'none'
      });
    } else {
      wx.showToast({
        title: '昵称审核未通过',
        icon: 'none'
      });
    }
  },

  onGenderChange(e) {
    this.personInfoFieldChange('gender', e);
  },

  onIntroductionChange(e) {
    this.personInfoFieldChange('introduction', e);
  },

  onPhotosRemove(e) {
    const { index } = e.detail;
    const { photos } = this.data.personInfo;

    photos.splice(index, 1);
    this.setData({
      'personInfo.photos': photos,
    });
  },

  onPhotosSuccess(e) {
    const { files } = e.detail;
    this.setData({
      'personInfo.photos': files,
    });
  },

  onPhotosDrop(e) {
    const { files } = e.detail;
    this.setData({
      'personInfo.photos': files,
    });
  },

  async onSaveInfo() {
    // 验证必填项
    if (!this.data.personInfo.name || this.data.personInfo.name.trim() === '') {
      wx.showToast({
        title: '请输入用户名',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({ title: '保存中...' });
    
    try {
      console.log('Saving profile:', {
        name: this.data.personInfo.name,
        avatar: this.data.personInfo.image
      });
      
      // 更新用户资料
      const response = await request('/api/user/profile', 'PUT', {
        name: this.data.personInfo.name.trim(),
        avatar: this.data.personInfo.image || null
      });
      
      console.log('Save response:', response);
      
      wx.hideLoading();
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });
      
      // 返回上一页
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (error) {
      wx.hideLoading();
      console.error('保存失败:', error);
      wx.showToast({
        title: error.message || '保存失败',
        icon: 'error'
      });
    }
  },
});
