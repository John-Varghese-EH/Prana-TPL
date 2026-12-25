"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { RoutingEnvironment } from "@/lib/types/domain";

const STORAGE_KEY = "prana_env_conditions";

interface EnvState {
  isMonsoonRain: boolean;
  isNightMode: boolean;
}

interface EnvContextValue extends EnvState {
  environment: RoutingEnvironment;
  alphaWeather: number;
  alphaNight: number;
  setEnvState: (next: EnvState) => void;
  setEnvironment: (next: RoutingEnvironment) => void;
}

const DEFAULT_ENV: EnvState = {
  isMonsoonRain: true,
  isNightMode: true,
};

const EnvContext = createContext<EnvContextValue>({
  ...DEFAULT_ENV,
  environment: { weather: "MONSOON_RAIN", timeOfDay: "NIGHT" },
  alphaWeather: 1.35,
  alphaNight: 1.15,
  setEnvState: () => {},
  setEnvironment: () => {},
});

export function EnvProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<EnvState>(DEFAULT_ENV);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<EnvState>;
        if (
          typeof parsed.isMonsoonRain === "boolean" &&
          typeof parsed.isNightMode === "boolean"
        ) {
          setState({
            isMonsoonRain: parsed.isMonsoonRain,
            isNightMode: parsed.isNightMode,
          });
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setEnvState = useCallback((next: EnvState) => {
    setState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const setEnvironment = useCallback(
    (next: RoutingEnvironment) => {
      setEnvState({
        isMonsoonRain: next.weather === "MONSOON_RAIN",
        isNightMode: next.timeOfDay === "NIGHT",
      });
    },
    [setEnvState]
  );

  const value = useMemo<EnvContextValue>(
    () => ({
      ...state,
      environment: {
        weather: state.isMonsoonRain ? "MONSOON_RAIN" : "CLEAR",
        timeOfDay: state.isNightMode ? "NIGHT" : "DAY",
      },
      alphaWeather: state.isMonsoonRain ? 1.35 : 1.0,
      alphaNight: state.isNightMode ? 1.15 : 1.0,
      setEnvState,
      setEnvironment,
    }),
    [setEnvState, setEnvironment, state]
  );

  return <EnvContext.Provider value={value}>{children}</EnvContext.Provider>;
}

export function useEnvConditions() {
  return useContext(EnvContext);
}
