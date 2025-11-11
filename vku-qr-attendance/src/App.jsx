import React, { useMemo, useState } from 'react'
import Scanner from './components/Scanner.jsx'
import History from './components/History.jsx'
import { useAttendance } from './lib/storage.js'
import { exportCsvWeb } from './lib/csv.js'

export default function App() {
  const { records, addRecord, reset } = useAttendance()
  const [lastScan, setLastScan] = useState(null)
  const total = records.length

  const handleDetected = (raw) => {
    // Chuẩn hoá: bỏ khoảng trắng thừa, chuẩn Unicode
    const text = raw?.normalize('NFKC').trim()

    // Chấp nhận "ATTEND:22IT192", "ATTEND: 22IT192", "attend ：22it192", ...
    const m = /^ATTEND\s*[:：]\s*([A-Za-z0-9][A-Za-z0-9._-]*)$/i.exec(text)
    if (!m) {
      setLastScan({ ok: false, raw })
      return
    }
    const mssv = m[1].toUpperCase()
    const rec = addRecord(mssv)
    setLastScan({ ok: true, rec })
  }


  const exportCSV = async () => {
    await exportCsvWeb(records, 'attendance.csv')
  }

  return (
    <div style={{ maxWidth: 920, margin: '0 auto', padding: 16, fontFamily: 'system-ui, sans-serif' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <h1 style={{ margin: 0 }}>QR Attendance</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={exportCSV}>Export CSV</button>
          <button onClick={reset} style={{ background: '#e74c3c', color: 'white' }}>Reset</button>
        </div>
      </header>


      <p style={{ color: '#555' }}>
        Hướng camera vào QR chứa chuỗi dạng <code>ATTEND:&lt;MSSV&gt;</code>. Ví dụ: <code>ATTEND:21IT123</code>.
      </p>


      <Scanner onDetected={handleDetected} />


      {lastScan && (
        <div style={{ marginTop: 12, padding: 12, border: '1px solid #ddd', borderRadius: 8 }}>
          {lastScan.ok ? (
            <>
              <strong>Đã điểm danh:</strong> {lastScan.rec.mssv} — {new Date(lastScan.rec.time).toLocaleString()}
            </>
          ) : (
            <span style={{ color: '#c0392b' }}>QR không đúng định dạng: “{lastScan.raw}”</span>
          )}
        </div>
      )}


      <History records={records} />


      <footer style={{ marginTop: 24, color: '#777', fontSize: 12 }}>

      </footer>
    </div>
  )
}