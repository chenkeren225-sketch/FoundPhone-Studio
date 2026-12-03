// D1–D7 retain the tested clock rates; from D8 the browsing clock is slower.
export const DAY_EXPLORATION_MINUTES=120;
export const DAY10_CALL_MINUTES=30;
const carefulApps=new Set(["kakao","notes","calendar","coupang"]);
const protectedApps=new Set(["kakao","notes","calendar","coupang","phone","music","instagram","photos","twitter","threads","reminders","delivery","appstore"]);
export function gameMinuteMs(day:number,app:string,waitingForMessage=false):number {
  return (day>=8?carefulApps.has(app):app==="kakao"||app==="notes")?1000:day>=8||waitingForMessage?333:200;
}
export function protectsDayTransition(app:string,keyboard=false):boolean {
  return keyboard||protectedApps.has(app);
}
export function explorationTimeMet(start:unknown,minute:number,latched:unknown,duration=DAY_EXPLORATION_MINUTES):boolean{
  return typeof start==="number"&&(latched===true||(minute-start+1440)%1440>=duration);
}
