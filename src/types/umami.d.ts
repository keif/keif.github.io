interface Umami {
    track: (event: string, data?: Record<string, string | number | boolean>) => void;
}

declare global {
    interface Window {
        umami?: Umami;
    }
}

export {};
