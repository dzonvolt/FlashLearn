import { motion } from 'motion/react';
import { Moon, Bell, Volume2, LogOut, User, Languages } from 'lucide-react';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import { availableLanguages } from '../i18n';
import { toast } from 'sonner';

export const Settings = () => {
  const { user, logout } = useAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const { soundEnabled, setSoundEnabled, darkMode, setDarkMode, language, setLanguage, t } = useSettings();


  return (
    <div className="h-full overflow-auto p-6 pb-24">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">{t('settings.title')}</h2>

      {/* User Profile */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl shadow-md p-5 text-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <User className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm opacity-90">{t('settings.loggedAs')}</p>
              <p className="font-semibold text-lg">{user?.username}</p>
              {user?.createdAt && <p className="mt-1 text-sm">{t('settings.started')}: {new Date(user.createdAt).toLocaleDateString(language, { dateStyle: 'medium' })}</p>}
            </div>
          </div>
          <Button
            onClick={() => {
              if (confirm(t('settings.logoutConfirm'))) {
                logout();
                toast.success(t('settings.loggedOut'));
              }
            }}
            variant="secondary"
            className="w-full"
          >
            <LogOut className="w-4 h-4 mr-2" />
            {t('settings.logout')}
          </Button>
        </div>
      </div>

      {/* App Preferences */}
      <div className="mb-6">
        <h3 className="font-semibold text-lg text-gray-800 mb-4">{t('settings.prefs')}</h3>
        <div className="bg-white rounded-xl shadow-md border border-gray-200 divide-y">
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Volume2 className="w-5 h-5 text-gray-600" />
              <div>
                <p className="font-medium text-gray-800">{t('settings.sound')}</p>
                <p className="text-sm text-gray-500">{t('settings.soundDesc')}</p>
              </div>
            </div>
            <Switch
              aria-label={t('settings.sound')}
              checked={soundEnabled}
              onCheckedChange={setSoundEnabled}
            />
          </div>

          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-gray-600" />
              <div>
                <p className="font-medium text-gray-800">{t('settings.notif')}</p>
                <p className="text-sm text-gray-500">{t('settings.notifDesc')}</p>
              </div>
            </div>
            <Switch
              checked={notificationsEnabled}
              onCheckedChange={setNotificationsEnabled}
            />
          </div>

          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Moon className="w-5 h-5 text-gray-600" />
              <div>
                <p className="font-medium text-gray-800">{t('settings.dark')}</p>
                <p className="text-sm text-gray-500">{t('settings.darkDesc')}</p>
              </div>
            </div>
            <Switch
              checked={darkMode}
              onCheckedChange={setDarkMode}
              aria-label={t('settings.dark')}
            />
          </div>

          <div className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <Languages className="w-5 h-5 text-gray-600" />
              <div>
                <p className="font-medium text-gray-800">{t('settings.language')}</p>
                <p className="text-sm text-gray-500">{t('settings.languageDesc')}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('settings.language')}>
              {availableLanguages.map(({ code, label }) => (
                <Button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={language === code}
                  variant={language === code ? 'default' : 'outline'}
                  onClick={() => setLanguage(code)}
                  className="min-h-11 focus-visible:ring-2"
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="mt-8 bg-gray-50 rounded-xl p-5 border border-gray-200">
        <h3 className="font-semibold text-gray-800 mb-2">{t('settings.about')}</h3>
        <p className="text-sm text-gray-600 mb-2">{t('settings.version')}</p>
        <p className="text-xs text-gray-500">
          {t('settings.aboutText')}
        </p>
      </div>
    </div>
  );
};
