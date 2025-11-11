import React, { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader, BarcodeFormat, DecodeHintType } from '@zxing/library'

export default function Scanner({ onDetected }) {
    const videoRef = useRef(null)
    const [error, setError] = useState(null)
    const [devices, setDevices] = useState([])
    const [deviceId, setDeviceId] = useState('')   // ưu tiên back camera nếu có
    const [active, setActive] = useState(true)
    const readerRef = useRef(null)

    // Liệt kê camera & chọn camera sau nếu có
    useEffect(() => {
        let mounted = true
        const listCams = async () => {
            try {
                // yêu cầu quyền trước để enumerateDevices trả đủ thông tin
                await navigator.mediaDevices.getUserMedia({ video: true })
                const all = await navigator.mediaDevices.enumerateDevices()
                const cams = all.filter(d => d.kind === 'videoinput')
                if (!mounted) return
                setDevices(cams)

                // chọn camera có tên chứa 'back'/'rear' hoặc có facingMode environment
                const back = cams.find(d => /back|rear|environment/i.test(d.label))
                setDeviceId(back?.deviceId || cams[0]?.deviceId || '')
            } catch (e) {
                setError(e.message || String(e))
            }
        }
        listCams()
        return () => { mounted = false }
    }, [])

    useEffect(() => {
        if (!active || !deviceId) return
        const videoEl = videoRef.current
        const reader = new BrowserMultiFormatReader()
        readerRef.current = reader

        // Hints: chỉ quét QR để nhanh & chính xác hơn
        const hints = new Map()
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE])

        setError(null)

        // Bắt đầu decode stream từ device đã chọn
        reader.decodeFromVideoDevice(
            deviceId,
            videoEl,
            (result, err) => {
                if (result) {
                    onDetected?.(result.getText())
                    // tuỳ bạn: có thể tạm dừng 800ms để tránh lặp nhiều lần
                    // setActive(false); setTimeout(() => setActive(true), 800)
                }
                if (err && err?.name === 'NotAllowedError') {
                    setError('Bị chặn quyền camera. Hãy cấp quyền trong trình duyệt/Android.')
                }
            },
            hints
        ).catch(e => setError(e.message || String(e)))

        return () => {
            reader.reset()
        }
    }, [active, deviceId, onDetected])

    return (
        <section style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button onClick={() => setActive(a => !a)}>
                    {active ? 'Tạm dừng' : 'Quét tiếp'}
                </button>

                <select
                    value={deviceId}
                    onChange={e => setDeviceId(e.target.value)}
                    style={{ padding: 6 }}
                >
                    {devices.map(d => (
                        <option key={d.deviceId} value={d.deviceId}>
                            {d.label || `Camera ${d.deviceId.slice(0, 6)}…`}
                        </option>
                    ))}
                </select>

                {error && <span style={{ color: '#c0392b' }}>Lỗi: {error}</span>}
            </div>

            <div style={{ marginTop: 8, borderRadius: 8, overflow: 'hidden', border: '1px solid #ddd' }}>
                <video
                    ref={videoRef}
                    style={{ width: '100%', maxHeight: 360, background: '#000' }}
                    muted
                    playsInline
                    autoPlay
                />
            </div>

            <small style={{ color: '#666' }}>
                Mẹo: Đưa QR vào giữa khung, đủ sáng; nếu mờ hãy đổi camera ở combobox.
            </small>
        </section>
    )
}
