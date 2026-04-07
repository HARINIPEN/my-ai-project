import React from 'react';
import { Mail, Calendar, Shield, MapPin, Briefcase, Loader2, Save, X } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { db, auth } from '../firebase';
import { User as UserType } from '../types';

export function Profile({ user }: { user: UserType | null }) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [editName, setEditName] = React.useState(user?.displayName || '');
  const [editRole, setEditRole] = React.useState(user?.role || 'employee');
  const [error, setError] = React.useState<string | null>(null);

  if (!user) return null;

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setIsSaving(true);
    setError(null);
    try {
      // Update Firebase Auth
      await updateProfile(auth.currentUser, { displayName: editName });
      
      // Update Firestore
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: editName,
        role: editRole
      });
      
      setIsEditing(false);
    } catch (err: any) {
      console.error("Error updating profile:", err);
      setError(err.message || "Failed to update profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditName(user.displayName);
    setEditRole(user.role);
    setIsEditing(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-emerald-500 to-teal-600" />
        <div className="px-8 pb-8">
          <div className="relative flex justify-between items-end -mt-12 mb-6">
            <div className="w-24 h-24 rounded-2xl bg-white p-1 shadow-lg">
              <div className="w-full h-full rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 text-3xl font-bold border border-emerald-200">
                {editName[0] || user.displayName[0]}
              </div>
            </div>
            <div className="flex gap-2">
              {isEditing ? (
                <>
                  <button 
                    onClick={handleSave}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-6 py-2 bg-emerald-600 text-white rounded-xl font-medium hover:bg-emerald-700 transition-colors disabled:opacity-70"
                  >
                    {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    Save
                  </button>
                  <button 
                    onClick={handleCancel}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-6 py-2 bg-white border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition-colors disabled:opacity-70"
                  >
                    <X size={18} />
                    Cancel
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => setIsEditing(true)}
                  className="px-6 py-2 bg-white border border-slate-200 rounded-xl text-slate-700 font-medium hover:bg-slate-50 transition-colors"
                >
                  Edit Profile
                </button>
              )}
            </div>
          </div>
          
          <div className="space-y-3">
            {error && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs rounded-xl mb-4">
                {error}
              </div>
            )}
            {isEditing ? (
              <div className="space-y-4 max-w-md">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Full Name</label>
                  <input 
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Role</label>
                  <select 
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as 'employee' | 'manager')}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  >
                    <option value="employee">Software Engineer</option>
                    <option value="manager">Operational Manager</option>
                  </select>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-slate-900">{user.displayName}</h2>
                <p className="text-slate-500 font-medium">{user.role === 'manager' ? 'Operational Manager' : 'Software Engineer'}</p>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
            <InfoItem icon={<Mail size={18} />} label="Email Address" value={user.email} />
            <InfoItem icon={<Briefcase size={18} />} label="Department" value="Operations" />
            <InfoItem icon={<Calendar size={18} />} label="Joined Date" value={user.joinedDate} />
            <InfoItem icon={<Shield size={18} />} label="Account Role" value={user.role.charAt(0).toUpperCase() + user.role.slice(1)} />
            <InfoItem icon={<MapPin size={18} />} label="Location" value="Remote" />
          </div>
        </div>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-800 mb-6">Account Settings</h3>
        <div className="space-y-4">
          <SettingToggle title="Email Notifications" description="Receive daily productivity summaries via email" defaultChecked />
          <SettingToggle title="Public Profile" description="Allow other team members to see your performance metrics" defaultChecked={false} />
          <SettingToggle title="Two-Factor Authentication" description="Add an extra layer of security to your account" defaultChecked />
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
      <div className="text-slate-400">{icon}</div>
      <div>
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-medium text-slate-700">{value}</p>
      </div>
    </div>
  );
}

function SettingToggle({ title, description, defaultChecked }: { title: string, description: string, defaultChecked: boolean }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-slate-100 last:border-0">
      <div>
        <p className="font-medium text-slate-800">{title}</p>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
      <label className="relative inline-flex items-center cursor-pointer">
        <input type="checkbox" className="sr-only peer" defaultChecked={defaultChecked} />
        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
      </label>
    </div>
  );
}
