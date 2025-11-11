import { useEffect, useState, useCallback } from 'react'


const KEY = 'qr_attendance_records_v1'


function load() {
    try {
        const raw = localStorage.getItem(KEY)
        return raw ? JSON.parse(raw) : []
    } catch (e) {
        return []
    }
}


function save(list) {
    try {
        localStorage.setItem(KEY, JSON.stringify(list))
    } catch (e) { }
}


export function useAttendance() {
    const [records, setRecords] = useState(() => load())


    useEffect(() => { save(records) }, [records])


    const addRecord = useCallback((mssv) => {
        const rec = { id: crypto.randomUUID(), mssv, time: new Date().toISOString() }
        setRecords(prev => [rec, ...prev])
        return rec
    }, [])


    const reset = useCallback(() => setRecords([]), [])


    return { records, addRecord, reset }
}