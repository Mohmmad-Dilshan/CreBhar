import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { useTasksStore } from '@/features/tasks';

/**
 * Route fallback when /add is opened via deep link; delegates to AddTaskSheet modal.
 */
export default function AddRouteRedirect() {
  const router = useRouter();
  const openAddSheet = useTasksStore((s) => s.openAddSheet);

  useEffect(() => {
    openAddSheet('today');
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [openAddSheet, router]);

  return <View />;
}
