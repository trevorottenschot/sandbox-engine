// Item IDs are shared by recipes, inventory, and placeable surfaces.
export const BUILD_GRID=16,BUILD_REACH=168;
export const structures=Object.freeze({
  wood_platform:{kind:'oneWay',material:'wood',w:64,h:16},
  wood_wall:{kind:'solid',material:'wood',w:32,h:64},
  stone_platform:{kind:'oneWay',material:'stone',w:64,h:16},
  stone_wall:{kind:'solid',material:'stone',w:32,h:64}
});
export const recipes=Object.freeze({
  wood_platform:{ingredients:{wood:2},output:{id:'wood_platform',count:1}},
  wood_wall:{ingredients:{wood:3},output:{id:'wood_wall',count:1}},
  stone_platform:{ingredients:{stone:2},output:{id:'stone_platform',count:1}},
  stone_wall:{ingredients:{stone:3},output:{id:'stone_wall',count:1}}
});
