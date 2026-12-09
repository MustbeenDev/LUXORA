import { useContext } from 'react';
import { ContentContext } from '../Context/ContentContext';

export function useContent() {
  const context = useContext(ContentContext);
  if (!context) throw new Error('useContent must be used inside <ContentProvider>.');
  return context;
}