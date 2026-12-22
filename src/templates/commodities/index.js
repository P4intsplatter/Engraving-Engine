import {hardTack,openSack,saltPork,cannedPeaches,rocks,ingots,goldDust,timber,planks,spokes,fabric,blankets,toolsArt,whiskey} from './families.js';
const byKind=(fn,kind)=>(d,e)=>fn(d,e,kind);
export const commodityArt=Object.freeze({
 'goods-hard_tack':hardTack,
 'goods-cornmeal':byKind(openSack,'cornmeal'),
 'goods-salt_pork':saltPork,
 'goods-dried_beans':byKind(openSack,'beans'),
 'goods-coffee_beans':byKind(openSack,'coffee'),
 'goods-canned_peaches':cannedPeaches,
 'goods-iron_ore':byKind(rocks,'iron'),
 'goods-copper_ingots':byKind(ingots,'copper'),
 'goods-silver_bullion':byKind(ingots,'silver'),
 'goods-gold_dust':goldDust,
 'goods-pine_timber':timber,
 'goods-cedar_shingles':byKind(planks,'shingle'),
 'goods-wagon_spokes':spokes,
 'goods-redwood_planks':byKind(planks,'plank'),
 'goods-canvas_bolt':byKind(fabric,'canvas'),
 'goods-denim_bolts':byKind(fabric,'denim'),
 'goods-wool_blankets':blankets,
 'goods-picks_shovels':toolsArt,
 'goods-gateway_whiskey':whiskey,
 'goods-bituminous_coal':byKind(rocks,'coal')
});
