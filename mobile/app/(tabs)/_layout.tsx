import React from 'react';
import { Tabs } from 'expo-router';
import { Colors } from '../../constants/theme';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={() => null}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: Colors.skyMid },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Foldly' }} />
    </Tabs>
  );
}
