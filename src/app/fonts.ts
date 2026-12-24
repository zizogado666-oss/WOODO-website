import { IBM_Plex_Sans_Arabic, Instrument_Sans, Jost, Reem_Kufi } from "next/font/google";

const display = Jost({ subsets: ["latin"], variable: "--font-jost" });
const kufi = Reem_Kufi({ subsets: ["arabic"], variable: "--font-kufi", preload: false });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["300", "400", "500"], variable: "--font-plex-ar", preload: false });

export const fonts = `${display.variable} ${sans.variable} ${arabic.variable} ${kufi.variable}`;
