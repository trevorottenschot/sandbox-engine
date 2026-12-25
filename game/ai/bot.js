export function botIntent(bot,world){
  const player=world.player;
  if(world.botMode!=='spar'||player.hp<=0||bot.hp<=0||bot.downed||bot.carriedBy)return {};
  const dx=player.x-bot.x,dy=player.y-bot.y;
  if(Math.abs(dx)>560)return {};
  return {move:Math.abs(dx)>47?Math.sign(dx)*.65:0,
    jump:bot.ground&&dy<-65&&Math.abs(dx)<130,
    face:Math.sign(dx),aim:Math.atan2(dy,dx),attack:Math.abs(dx)<58&&Math.abs(dy)<45};
}
