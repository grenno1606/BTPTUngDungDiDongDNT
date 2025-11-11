export function toCsv(records) {
    const header = ['id', 'mssv', 'time']
    const rows = records.map(r => [r.id, r.mssv, r.time])
    const all = [header, ...rows]
    return all.map(row => row.map(cell => {
        const v = String(cell ?? '')
        if (v.includes(',') || v.includes('"') || v.includes('\n')) {
            return '"' + v.replace(/"/g, '""') + '"'
        }
        return v
    }).join(',')).join('\n')
}


export async function exportCsvWeb(records, filename = 'attendance.csv') {
    const csv = toCsv(records)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
}