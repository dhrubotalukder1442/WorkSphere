import { useEffect, useState } from 'react';
import { MapPin, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../api/axios';

export default function AttendanceCard() {
  const [logs, setLogs] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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

  return (
    <div className="space-y-6">
      {/* GPS Action Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-indigo-600" />
            GPS-Verified Daily Attendance (50m Radius)
          </h3>
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Haversine Verified
          </span>
        </div>

        {message && (
          <div className="mb-4 flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="mb-4 flex items-center gap-2 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex gap-4">
          <button
            disabled={loading}
            onClick={() => handleAttendance('in')}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-medium py-2.5 rounded-lg cursor-pointer"
          >
            {loading ? 'Verifying GPS...' : 'GPS Check-In'}
          </button>
          <button
            disabled={loading}
            onClick={() => handleAttendance('out')}
            className="flex-1 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-400 text-white text-sm font-medium py-2.5 rounded-lg cursor-pointer"
          >
            {loading ? 'Verifying GPS...' : 'GPS Check-Out'}
          </button>
        </div>
      </div>

      {/* Attendance History Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-semibold text-slate-800">My Attendance Logs</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium">Date</th>
                <th className="px-6 py-3 font-medium">Check-In</th>
                <th className="px-6 py-3 font-medium">Check-Out</th>
                <th className="px-6 py-3 font-medium">Worked Hours</th>
                <th className="px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.attendanceId}>
                  <td className="px-6 py-3 text-slate-800">
                    {new Date(log.attendanceDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-3 text-slate-600">
                    {log.checkInTime ? new Date(log.checkInTime).toLocaleTimeString() : '—'}
                  </td>
                  <td className="px-6 py-3 text-slate-600">
                    {log.checkOutTime ? new Date(log.checkOutTime).toLocaleTimeString() : '—'}
                  </td>
                  <td className="px-6 py-3 text-slate-600">{log.workedHours}h</td>
                  <td className="px-6 py-3">
                    <span className="text-xs font-medium bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-6 text-center text-slate-500">
                    No attendance records yet.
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