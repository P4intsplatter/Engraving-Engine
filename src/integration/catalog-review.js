import {commodityCatalog} from '../templates/commodities/catalog.js';
import {latestVersion} from '../core/recipe.js';
const reasons={
 cornmeal:'soft sack and loose grain need deformable surfaces',
 dried_beans:'soft sack and individually seated beans need deformable surfaces',
 coffee_beans:'soft sack, beans and scoop need compound geometry',
 salt_pork:'organic slab, rind and twine need curved material boundaries',
 gold_dust:'open concave pan needs inner-wall and contents occlusion',
 picks_shovels:'compound tool heads and handle attachments need a dedicated component family'
};
export const catalogReview=Object.freeze(commodityCatalog.map(item=>Object.freeze({
 ...item,version:latestVersion(item.template),
 status:reasons[item.id]?'deferred':'candidate',
 reason:reasons[item.id]??'projected geometry and surface marks; visual acceptance pending'
})));
export const isDeferred=id=>catalogReview.some(r=>r.id===id&&r.status==='deferred');
