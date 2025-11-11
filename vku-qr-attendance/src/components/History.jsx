import React, { useMemo, useState } from 'react'


export default function History({ records }) {
    const [q, setQ] = useState('')
    const filtered = useMemo(() => {
        const s = q.trim().toLowerCase()
        if (!s) return records
        return records.filter(r => r.mssv.toLowerCase().includes(s))
    }, [q, records])


    return (
        <section style={{ marginTop: 16 }}>
            <h2 style={{ margin: '8px 0' }}>Lịch sử ({records.length})</h2>
            <input
                placeholder="Tìm MSSV…"
                value={q}
                onChange={e => setQ(e.target.value)}
                style={{ width: '100%', padding: 8, border: '1px solid #ddd', borderRadius: 8 }}
            />
            <div style={{ marginTop: 8, border: '1px solid #eee', borderRadius: 8, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead style={{ background: '#fafafa' }}>
                        <tr>
                            <th style={{ textAlign: 'left', padding: 8, borderBottom: '1px solid #eee' }}>#</th>
                            <th style={{ textAlign: 'left', padding: 8, borderBottom: '1px solid #eee' }}>MSSV</th>
                            <th style={{ textAlign: 'left', padding: 8, borderBottom: '1px solid #eee' }}>Thời gian</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((r, i) => (
                            <tr key={r.id}>
                                <td style={{ padding: 8, borderBottom: '1px solid #f3f3f3' }}>{i + 1}</td>
                                <td style={{ padding: 8, borderBottom: '1px solid #f3f3f3', fontWeight: 600 }}>{r.mssv}</td>
                                <td style={{ padding: 8, borderBottom: '1px solid #f3f3f3' }}>{new Date(r.time).toLocaleString()}</td>
                            </tr>
                        ))}
                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan={3} style={{ padding: 12, color: '#777' }}>Không có bản ghi.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    )
}