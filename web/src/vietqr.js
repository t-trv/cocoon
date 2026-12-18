// Tạo chuỗi VietQR (chuẩn EMVCo/NAPAS) chuyển nhanh 24/7 tới tài khoản shop, kèm số tiền và nội dung.
export const BANK = { bin: "970422", name: "MB Bank", account: "86867939912205" };

const tlv = (id, value) => id + String(value.length).padStart(2, "0") + value;

function crc16(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function vietQRPayload(amount, content) {
  const account = tlv("00", "A000000727") + tlv("01", tlv("00", BANK.bin) + tlv("01", BANK.account)) + tlv("02", "QRIBFTTA");
  const body =
    tlv("00", "01") + tlv("01", "12") + tlv("38", account) + tlv("53", "704") +
    tlv("54", String(amount)) + tlv("58", "VN") + tlv("62", tlv("08", content)) + "6304";
  return body + crc16(body);
}
