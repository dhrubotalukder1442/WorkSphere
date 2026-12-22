import { useEffect, useState } from 'react';
import {
  MapPin, Clock, AlertCircle, CheckCircle2, LogIn, LogOut, ShieldCheck, CalendarDays,
} from 'lucide-react';
import api from '../api/axios';

export default function AttendanceCard() {
  const [logs, setLogs] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(new Date());

  const fetchMyAttendance = async () => {
    try {
      const res = await api.get('/attendance/my');
      setLogs(res.data);
    } catch {
      setError('Failed to load attendance history.');
    }
  };

  useEffect(() => {
    fetchMyAttendance();
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Capture browser GPS coordinates and send to check-in or check-out API
  const handleAttendance = (type) => {
    setMessage('');
    setError('');
    if (!navigator.geolocation) {
      setError('GPS Geolocation is not supported by your browser.');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const endpoint = type === 'in' ? '/attendance/check-in' : '/attendance/check-out';
          const res = await api.post(endpoint, {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
          setMessage(res.data.message);
          fetchMyAttendance();
        } catch (err) {
          setError(err.response?.data?.error || 'Attendance action failed.');
        } finally {
          setLoading(false);
        }
      },
      () => {
        setError('GPS permission denied. Please allow location access to check in/out.');
        setLoading(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const totalHours = logs.reduce((sum, l) => sum + (Number(l.workedHours) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Live Clock Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-md">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
              <MapPin className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" /> Haversine 50m Verified
              </div>
              <h3 className="text-xl font-bold tracking-tight mt-0.5">
                GPS Daily Attendance
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Check in and out securely within the configured office geofence.
              </p>
            </div>
          </div>

          <div className="bg-white/10 border border-white/15 rounded-2xl px-5 py-3 text-right shrink-0">
            <p className="text-2xl font-bold tabular-nums tracking-tight leading-none">
              {now.toLocaleTimeString()}
            </p>
            <p className="text-[11px] text-slate-300 mt-1">
              {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
        </div>
        <div className="absolute -right-8 -top-8 w-40 h-40 bg-indigo-500/20 rounded-full blur-2xl" />
      </div>

      {/* GPS Action Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-semibold text-slate-900">Record Today&apos;s Attendance</h4>
            <p className="text-xs text-slate-500 mt-0.5">Your browser shares live coordinates for server-side distance verification.</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 font-semibold px-3 py-1 rounded-full">
              <CalendarDays className="w-3.5 h-3.5" /> {logs.length} Days
            </span>
            <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 font-semibold px-3 py-1 rounded-full">
              <Clock className="w-3.5 h-3.5" /> {totalHours.toFixed(2)}h Total
            </span>
          </div>
        </div>

        {message && (
          <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2.5 bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <button
            disabled={loading}
            onClick={() => handleAttendance('in')}
            className="flex items-center justify-center gap-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-semibold py-3.5 rounded-xl shadow-sm transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {loading ? 'Verifying GPS...' : 'GPS Check-In'}
          </button>
          <button
            disabled={loading}
            onClick={() => handleAttendance('out')}
            className="flex items-center justify-center gap-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold py-3.5 rounded-xl shadow-sm transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {loading ? 'Verifying GPS...' : 'GPS Check-Out'}
          </button>
        </div>
      </div>

      {/* Attendance History Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <div>
            <h4 className="font-semibold text-slate-900">My Attendance Logs</h4>
            <p className="text-xs text-slate-500">Last 30 recorded days</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-6 py-3 font-semibold">Date</th>
                <th className="px-6 py-3 font-semibold">Check-In</th>
                <th className="px-6 py-3 font-semibold">Check-Out</th>
                <th className="px-6 py-3 font-semibold">Worked Hours</th>
                <th className="px-6 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => {
                const isCorrected = log.status === 'Corrected';
                return (
                  <tr key={log.attendanceId} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {new Date(log.attendanceDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 tabular-nums">
                      {log.checkInTime ? new Date(log.checkInTime).toLocaleTimeString() : '—'}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 tabular-nums">
                      {log.checkOutTime ? new Date(log.checkOutTime).toLocaleTimeString() : '—'}
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-slate-800 tabular-nums">
                      {log.workedHours ?? 0}h
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                          isCorrected
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${isCorrected ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                        {log.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500 text-sm">
                    No attendance records yet. Use GPS Check-In above to log your first day.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}