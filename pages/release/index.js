// pages/release/index.js
import request from '~/api/request';
import config from '~/config';
Page({
    /**
     * 页面的初始数据
     */
    data: {
        context: "",
        originFiles: [],
        gridConfig: {
            column: 4,
            width: 160,
            height: 160,
        },
        config: {
            count: 1,
        },
        tags: ['AI绘画', '版权素材', '原创', '风格灵动'],
    },
    handleSuccess(e) {
        const { files } = e.detail;

        this.setData({
            originFiles: files,
        });
    },
    handleRemove(e) {
        const { index } = e.detail;
        const { originFiles } = this.data;
        originFiles.splice(index, 1);
        this.setData({
            originFiles,
        });
    },
    gotoMap() {
        wx.showToast({
            title: '获取当前位置...',
            icon: 'none',
            image: '',
            duration: 1500,
            mask: false,
            success: () => { },
            fail: () => { },
            complete: () => { },
        });
    },
    saveDraft() {
        wx.reLaunch({
            url: `/pages/home/index?oper=save`,
        });
    },
    handleContext(e) {
        console.log(e)
        this.setData({
            context: e.detail.value
        })
    },
    release() {
        // console.log(e)
        let imgs = [];
        const { context, originFiles } = this.data;
        if (!context || context.length < 5) {
            wx.showToast({
                title: '请输入发布内容，至少5个字',
                icon: 'error'
            })
            return;
        }
        if (originFiles.length == 0) {
            wx.showToast({
                title: '请至少上传一张图片',
                icon: 'error'
            })
            return;
        }
        originFiles.forEach(v => {
            wx.uploadFile({
                filePath: v.url,
                name: 'image',
                url: config.baseUrl + "/api/upload_pic",
                header: {
                    "Authorization": "Bearer " + wx.getStorageSync("access_token")
                },
                success(res) {
                    let data = JSON.parse(res.data);
                    if (data.code == 200) {
                        imgs.push(data.data.image_url[0]);
                        if (imgs.length == originFiles.length) {
                            // 全部上传完成，提交发布请求
                            request("/api/block/new", "post", {
                                context: context,
                                imgs: imgs
                            }).then((res) => {
                                console.log(res)
                                wx.reLaunch({
                                    url: `/pages/home/index?oper=release`,
                                });
                            })
                        }
                    } else {
                        wx.showToast({
                            title: data.message || '图片上传失败',
                            icon: 'error'
                        })
                    }
                }
            })
        })
    },
});
