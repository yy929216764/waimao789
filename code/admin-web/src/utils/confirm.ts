import { ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message-box/style/css'

export interface ConfirmOptions {
  title?: string
  danger?: boolean
  confirmText?: string
  cancelText?: string
}

/** 统一确认弹窗：删除 / 清空 / 解锁 / 续期等破坏或高影响操作；危险操作红色主按钮 */
export async function confirmAction(message: string, options: ConfirmOptions = {}): Promise<boolean> {
  const { title = '操作确认', danger = false, confirmText = '确定', cancelText = '取消' } = options
  try {
    await ElMessageBox.confirm(message, title, {
      confirmButtonText: confirmText,
      cancelButtonText: cancelText,
      type: danger ? 'warning' : 'info',
      confirmButtonClass: danger ? 'adm-confirm-danger' : 'adm-confirm-primary',
      customClass: 'adm-message-box',
      autofocus: false,
      distinguishCancelAndClose: true,
      closeOnClickModal: false,
    })
    return true
  } catch {
    return false
  }
}
