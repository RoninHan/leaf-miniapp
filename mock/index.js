import Mock from './WxMock';
// 导入包含path和data的对象
import homeMock from './home/index';
import searchMock from './search/index';
import dataCenter from './dataCenter/index';
import my from './my/index';

export default () => {
  // 在这里添加新的mock数据（已移除登录相关 mock，登录统一走真实后端）
  const mockData = [...homeMock, ...searchMock, ...dataCenter, ...my];
  mockData.forEach((item) => {
    Mock.mock(item.path, { code: 200, success: true, data: item.data });
  });
};
