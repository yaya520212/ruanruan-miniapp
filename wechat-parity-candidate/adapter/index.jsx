import './install.js';
import { prepareImages } from './prepareImages.cjs';
import React from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/index.css';
import App from '../../src/App.jsx';
import {installBackup} from './installBackup.js';
import BackupStatus from './BackupStatus.jsx';
export default async function createApp() {
  wx.showLoading({title:"准备书页…",mask:true});
  try { await installBackup(); await prepareImages(wx, window.__bookAssets || []); } catch (error) { window.__parityErrors=[...(window.__parityErrors||[]),String(error.message||error)]; wx.hideLoading(); wx.showModal({title:"书页尚未准备好",content:error.message === "LEGACY_IMPORT_DEFERRED" ? "旧书页仍在本机。重新打开后，请先确认是否归入当前微信账号；我们不会用空书覆盖它。" : "暂时无法核对账号或恢复书页。已有记录不会清空，请检查网络后重新打开。",showCancel:false}); throw error; }
  wx.hideLoading();
  const container = document.createElement('div');
  container.id = 'root';
  document.body.appendChild(container);
  const root = createRoot(container, { onUncaughtError(error) { window.__parityErrors = [...(window.__parityErrors || []), String(error?.message || error)]; console.error("PARITY_RUNTIME", error); } });
  root.render(<><App /><BackupStatus /></>);
  window.addEventListener('wxunload', () => root.unmount());
}
