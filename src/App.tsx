import { useEffect, useState } from 'react';
import { ClassmateStudio } from './components/ClassmateStudio';
import { LaunchSequenceOverlay } from './components/LaunchSequenceOverlay';

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  return (
    <>
      {showIntro && (
        <LaunchSequenceOverlay
          darkMode={darkMode}
          onEnterApp={() => setShowIntro(false)}
        />
      )}
      <ClassmateStudio
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onReplayFullIntro={() => setShowIntro(true)}
      />
    </>
  );
}
