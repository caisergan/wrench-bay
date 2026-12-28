import { src } from '../lib/world.mjs';
import { places, goals, missions, saves } from './rules.mjs';
import { garage, paint, upgrades, wash, lounge, paintAndFerry, managers, dispatcher } from './effects.mjs';
import { offersCrew, offersCrew2, offersGarage, offersGarage2, offersTown, offersTown2, offersLate, offersLate2, offersLate3, specialRules, specialJobs } from './specials.mjs';
import { projectBubble, projectWoody, projectSurfvan, projectHotrod, projectFinback, projectGt, projectReload, projectRules, projectShare } from './projects.mjs';
import { till, dinerLevels, dinerStaff, dinerHand, dinerLeave, dinerGuide, lunchRun, lunchBusy, lunchWorth, townHour1, townHour2 } from './diner.mjs';
import { streets1, streets2, streetsGarage, streetsPlayer, streetsParks, streetsAgainst, folk1, folk2, stops, streetsKerb } from './town-life.mjs';
import { trafficGas, trafficQuickfit, trafficTow } from './traffic.mjs';
import { gasLevels, gasStaff, gasHand, gasLeave, gasGarage, pitLevels, pitStaff, pitHand, pitLeave, placesGuide } from './places.mjs';
import { guide, guideTown } from './guide.mjs';
import { peopleDoors, peopleWork } from './people.mjs';
import { driveCourses, driveSmooth, driveRough, driveRules } from './drive.mjs';
import { truckLaps30, truckLaps60, truckTow30, truckTow30b, truckTow60, truckTow60b, truckClassic, truckTrial, truckLot, truckLot2 } from './truck.mjs';
import { passFull, passHalf, passStops, passStops2, passSlow, passAcross, passHook, passHook2, passLane, passDriver, passRate, passJams } from './pass.mjs';
import { atTheWheel, liftKept, liftKept2, liftMeets } from './wheel.mjs';
import { starShops, starAlone, starAlone2, starRules, starReload, starPhotos } from './star.mjs';
import { clubGuide, clubOpens, clubStars, clubStaff, clubNobody, clubLeave, clubReload, clubBar, clubCrew, clubMore, clubManager, clubSeats, clubWish } from './club.mjs';
import { clubHour1, clubHour2, clubHour3 } from './club-hour.mjs';
import { shopFirst, shopSecond, shopMarket, shopBot, shopWalk, shopMoney, shopInTheWay, shopLeave1, shopLeave2, shopLeave3, shopLeave4 } from './shop.mjs';
import { catBusy, catLate, catCrew, catComes, catPlayer, catWorth, catReload } from './cat.mjs';
import { trialRules, trialLap, trialLeave, trialReload, trialSeen } from './trial.mjs';
import { fishGood, fishClumsy, fishLeave, fishBucket, fishReload, fishWorth, fishAll } from './fish.mjs';
import { findsPlaces, findsPlaces2, findsHour1, findsHour2, findsHour3, findsHour4, findsHour5, findsHour6, findsTake, findsRules, findsReload } from './finds.mjs';
import { gullsPerch, gullsHour1, gullsHour2, gullsHour3, gullsHour4, gullsScare } from './gulls.mjs';
import { ferryTurns1, ferryTurns2, ferryTurns3, ferryTurns4, ferryBlocked, ferryWay, ferryReload } from './ferry.mjs';
import { ferrySail, ferrySailTruck, ferrySailLeave, ferrySailReload, ferrySailSkip } from './ferry-sail.mjs';
import { openings, specialPay } from './openings.mjs';
import { wayOutLane, wayOutLift, wayOutTruck, wayOutFoot, shutIn, notThrown, backOff, leftAtTheWheel, fetchedHome, makesRoom, flowLate1, flowLate2, flowLate3, flowLate4 } from './stuck.mjs';
import { perfectTurn, perfectPay, perfectPayGarage, perfectPayLate } from './turn.mjs';

// long ones first, so four workers finish at about the same time
export const JOBS = { truckTow30, truckTow30b, truckTow60, truckTow60b, truckLaps60, truckLaps30, truckClassic, truckTrial, truckLot, truckLot2, ferrySail, ferrySailTruck, ferrySailLeave, ferrySailReload, ferrySailSkip, shopFirst, shopSecond, shopMarket, shopBot, shopWalk, shopMoney, shopInTheWay, shopLeave1, shopLeave2, shopLeave3, shopLeave4, ferryTurns1, ferryTurns2, ferryTurns3, ferryTurns4, ferryBlocked, ferryReload, ferryWay, flowLate1, flowLate2, flowLate3, flowLate4, wayOutLift, wayOutLane, wayOutTruck, wayOutFoot, leftAtTheWheel, fetchedHome, makesRoom, backOff, shutIn, notThrown, catBusy, catLate, catCrew, catWorth, catComes, catPlayer, catReload, fishClumsy, fishAll, fishGood, fishWorth, fishLeave, fishReload, fishBucket, trialLap, trialLeave, trialReload, trialSeen, trialRules, gullsHour1, gullsHour2, gullsHour3, gullsHour4, gullsScare, gullsPerch, findsHour1, findsHour2, findsHour3, findsHour4, findsHour5, findsHour6, findsPlaces, findsPlaces2, findsReload, findsTake, findsRules, openings, specialPay, passFull, passHalf, passStops, passStops2, passSlow, passRate, passJams, passDriver, passHook, passHook2, passAcross, passLane, stops, streetsKerb, streets1, streets2, folk1, folk2, streetsGarage, streetsPlayer, streetsParks, streetsAgainst, gasLevels, gasStaff, gasHand, gasLeave, gasGarage, pitLevels, pitStaff, pitHand, pitLeave, placesGuide, till, dinerLevels, dinerStaff, dinerHand, dinerLeave, dinerGuide, lunchRun, lunchBusy, lunchWorth, townHour1, townHour2, trafficGas, trafficQuickfit, trafficTow, clubHour1, clubHour2, clubHour3, clubManager, clubWish, clubGuide, clubSeats, clubBar, clubMore, clubCrew, starReload, starPhotos, starRules, starAlone2, starAlone, starShops, driveRough, driveRules, projectRules, projectShare, projectReload, projectWoody, projectBubble, projectSurfvan, projectFinback, projectGt, projectHotrod, offersLate, offersLate2, offersLate3, offersGarage, offersGarage2, offersCrew, offersCrew2, offersTown, offersTown2, clubLeave, clubReload, clubOpens, clubNobody, clubStars, clubStaff, specialJobs, specialRules, managers, lounge, paint, upgrades, dispatcher, wash, garage, saves, places, paintAndFerry, goals, missions, peopleDoors, peopleWork, perfectTurn, perfectPay, perfectPayGarage, perfectPayLate, driveSmooth, driveCourses, atTheWheel, liftKept, liftKept2, liftMeets, guide, guideTown };

/** 'TABLE.id' of everything a player can buy with cash or start as a boost (places that open soon and what they sell left out). */
export async function forSale() {
  const C = await src('config.js'), out = [];
  for (const u of C.UNLOCKS) out.push('UNLOCKS.' + u.id);
  for (const u of C.PAINT_UNLOCKS) out.push('PAINT_UNLOCKS.' + u.id);
  if (!C.PROPERTIES.vip.soon) for (const u of C.VIP_UNLOCKS) out.push('VIP_UNLOCKS.' + u.id);
  for (const k in C.UPGRADES) out.push('UPGRADES.' + k);
  for (const k in C.PRO_UPGRADES) out.push('PRO_UPGRADES.' + k);
  for (const k in C.MANAGERS) if (!C.PROPERTIES[C.MANAGERS[k].property]?.soon) out.push('MANAGERS.' + k);
  for (const k in C.BOOSTS) out.push('BOOSTS.' + k);
  for (const id in C.PROPERTIES) if (!C.PROPERTIES[id].soon) C.PROPERTIES[id].levels.forEach((_, i) => out.push(`PROPERTIES.${id}.${i + 1}`));
  return out;
}
