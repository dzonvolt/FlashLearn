import { useNavigate } from 'react-router';
import { Button } from './ui/button';
import { Home } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';

export const NotFound = () => {
  const navigate = useNavigate();
  const { t } = useSettings();

  return (
    <div className="h-full flex items-center justify-center p-6">
      <div className="text-center">
        <div className="text-6xl font-bold text-gray-300 mb-4">404</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">{t('nf.title')}</h2>
        <p className="text-gray-600 mb-6">{t('nf.desc')}</p>
        <Button onClick={() => navigate('/')}>
          <Home className="w-4 h-4 mr-2" />
          {t('nf.home')}
        </Button>
      </div>
    </div>
  );
};
