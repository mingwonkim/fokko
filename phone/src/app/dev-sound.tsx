import { useEffect } from 'react';
import { Redirect } from 'expo-router';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { devPlus } from '@/domain/plus';
import { playAmbient, stopAmbient } from '@/audio/ambient';

const dev = devPlus(Platform.OS === 'ios' ? Constants.expoConfig?.ios?.bundleIdentifier : Constants.expoConfig?.android?.package);

/** 개발판 소리 진단 전용(fokko://dev-sound?sec=N): 숲 소리를 N초 틀고 끈다. 기록이 파일에 남는지 원격으로 확인하려고. 출시판은 홈으로. */
export default function DevSound() {
  useEffect(() => {
    if (!dev) return;
    const sec = 30;
    playAmbient('forest', 0.3);
    setTimeout(stopAmbient, sec * 1000); // 화면은 바로 홈으로 넘어가도 타이머는 돈다
  }, []);
  return <Redirect href="/" />;
}
