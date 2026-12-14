import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Target, Share2, BarChart3, ChevronRight, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import type { TKey } from '../i18n';

const features: { icon: typeof BookOpen; title: TKey; description: TKey; color: string }[] = [
  {
    icon: BookOpen,
    title: 'welcome.f1.title',
    description: 'welcome.f1.desc',
    color: 'from-blue-500 to-blue-600',
  },
  {
    icon: Target,
    title: 'welcome.f2.title',
    description: 'welcome.f2.desc',
    color: 'from-purple-500 to-purple-600',
  },
  {
    icon: Share2,
    title: 'welcome.f3.title',
    description: 'welcome.f3.desc',
    color: 'from-green-500 to-green-600',
  },
  {
    icon: BarChart3,
    title: 'welcome.f4.title',
    description: 'welcome.f4.desc',
    color: 'from-orange-500 to-orange-600',
  },
];

export const Welcome = () => {
  const { completeWelcome } = useAuth();
  const { t } = useSettings();
  const [currentStep, setCurrentStep] = useState(0);

  const handleNext = () => {
    if (currentStep < features.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      completeWelcome();
    }
  };

  const handleSkip = () => {
    completeWelcome();
  };

  const Icon = features[currentStep].icon;

  return (
    <div className="fixed inset-0 h-[100dvh] flex flex-col overflow-hidden bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <div className="px-6 py-4 sm:p-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-blue-600" />
          <span className="font-bold text-lg text-gray-800">FlashLearn</span>
        </div>
        <Button variant="ghost" onClick={handleSkip} className="text-gray-600">
          {t('welcome.skip')}
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center px-6 py-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="w-full max-w-md my-auto"
          >
            <div className={`bg-gradient-to-br ${features[currentStep].color} rounded-3xl p-5 sm:p-8 mb-4 sm:mb-6 shadow-2xl`}>
              <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-4 sm:p-6">
                <Icon className="w-14 h-14 sm:w-20 sm:h-20 mx-auto text-white drop-shadow-lg" />
              </div>
            </div>

            <div className="text-center">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2 sm:mb-3">
                {t(features[currentStep].title)}
              </h2>
              <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
                {t(features[currentStep].description)}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Controls */}
      <div className="px-6 py-4 sm:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-white border-t border-gray-200 shrink-0">
        {/* Progress Dots */}
        <div className="flex justify-center gap-2 mb-4 sm:mb-6">
          {features.map((_, index) => (
            <motion.div
              key={index}
              className={`h-2 rounded-full transition-all ${
                index === currentStep
                  ? 'w-8 bg-blue-600'
                  : 'w-2 bg-gray-300'
              }`}
              layoutId={index === currentStep ? 'activeDot' : undefined}
            />
          ))}
        </div>

        {/* Next Button */}
        <Button
          onClick={handleNext}
          className="w-full py-5 sm:py-6 text-base sm:text-lg"
          size="lg"
        >
          {currentStep < features.length - 1 ? (
            <>
              {t('welcome.next')}
              <ChevronRight className="w-5 h-5 ml-2" />
            </>
          ) : (
            <>
              {t('welcome.start')}
              <ChevronRight className="w-5 h-5 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
};