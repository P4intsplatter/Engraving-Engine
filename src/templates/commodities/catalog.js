// Initial production subset of Frontier-Freight's D2D data/goods.json.
// IDs are stable host identifiers. They are not economic simulation data.
export const commodityCatalog=Object.freeze([
 ['hard_tack','Hard Tack','food','biscuit'],
 ['cornmeal','Cornmeal','food','sack'],
 ['salt_pork','Salt Pork','food','cut'],
 ['dried_beans','Dried Beans','food','sack'],
 ['coffee_beans','Roasted Coffee','food','sack'],
 ['canned_peaches','Canned Peaches','food','tin'],
 ['iron_ore','Iron Ore','ore','rock'],
 ['copper_ingots','Copper Ingots','ore','ingot'],
 ['silver_bullion','Silver Bullion','ore','ingot'],
 ['gold_dust','Placer Gold','ore','pouch'],
 ['pine_timber','Pine Timber','lumber','timber'],
 ['cedar_shingles','Cedar Shingles','lumber','plank'],
 ['wagon_spokes','Hickory Spokes','lumber','spoke'],
 ['redwood_planks','Redwood Planks','lumber','plank'],
 ['canvas_bolt','Heavy Canvas','textile','roll'],
 ['denim_bolts','Indigo Denim','textile','roll'],
 ['wool_blankets','Wool Blankets','textile','fold'],
 ['picks_shovels','Picks & Shovels','tool','tool'],
 ['gateway_whiskey','Frontier Whiskey','luxury','barrel'],
 ['bituminous_coal','Bituminous Coal','fuel','rock']
].map(([id,name,category,family])=>Object.freeze({id,name,category,family,template:'goods-'+id})));
export const commodityTemplates=Object.freeze(commodityCatalog.map(x=>x.template));
