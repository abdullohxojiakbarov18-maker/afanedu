import React from 'react';
import Attendance from '../admin/Attendance';

// Reuses the shared Attendance Tracker; backend RBAC automatically scopes groups & records to this teacher
export default function TeacherAttendance() {
  return <Attendance />;
}

