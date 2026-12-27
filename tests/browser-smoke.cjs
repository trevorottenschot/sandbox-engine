// Optional Playwright smoke test. Start npm run serve first.
// Requires locally available playwright and Chromium (CHROMIUM_PATH may override).
const {chromium, devices}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
  try{
    const errors=[];
    const desktop=await browser.newPage({viewport:{width:1280,height:720}});
    desktop.on('pageerror',e=>errors.push(e.message));
    await desktop.goto('http://127.0.0.1:8000/play.html');
    await desktop.waitForFunction(()=>document.querySelector('#canvas').width>300);
    await desktop.screenshot({path:'/tmp/sandbox-desktop.png'});
    await desktop.locator('#craft').click();
    assert.ok(await desktop.locator('#craft-panel').isVisible());
    await desktop.getByRole('button',{name:'Craft wood wall',exact:true}).click();
    assert.match(await desktop.locator('#craft-materials').innerText(),/Wood 5/);
    await desktop.getByRole('button',{name:'Build wood wall',exact:true}).click();
    assert.ok(await desktop.locator('#build-mode').isVisible());
    assert.ok(await desktop.locator('#place-piece').isEnabled());
    await desktop.locator('#place-piece').click();
    await desktop.waitForFunction(()=>document.querySelector('#build-status').textContent.includes('×0'));
    assert.ok(!(await desktop.locator('#place-piece').isEnabled()));
    await desktop.locator('#cancel-build').click();
    await desktop.locator('#reset').click();
    const before=await desktop.locator('#canvas').evaluate(c=>c.toDataURL());
    await desktop.keyboard.down('d');await desktop.waitForTimeout(350);await desktop.keyboard.up('d');
    const after=await desktop.locator('#canvas').evaluate(c=>c.toDataURL());assert.notEqual(before,after);
    await desktop.keyboard.press('Digit2');await desktop.waitForFunction(()=>document.querySelector('#hotbar [data-weapon=pistol]').getAttribute('aria-pressed')==='true');
    await desktop.locator('#reset').click();
    await desktop.keyboard.press('Digit3');
    await desktop.keyboard.down('d');await desktop.waitForTimeout(550);await desktop.keyboard.up('d');
    await desktop.keyboard.down('j');await desktop.waitForTimeout(2900);await desktop.keyboard.up('j');
    await desktop.keyboard.press('r');
    await desktop.locator('#bag').click();
    assert.match(await desktop.locator('#inventory-grid button').nth(7).getAttribute('aria-label'),/Wood ×14/);
    await desktop.locator('#inventory-close').click();
    await desktop.locator('#spawn').click();
    assert.ok(await desktop.locator('#spawn-panel').isVisible());
    await desktop.getByRole('button',{name:/Training bot/}).click();
    await desktop.getByRole('button',{name:/Explosive barrel/}).click();
    assert.match(await desktop.locator('#spawn-feedback').innerText(),/spawned/);
    await desktop.locator('#clear-spawned').click();
    await desktop.locator('#spawn-close').click();
    await desktop.locator('#bots').click();await desktop.waitForFunction(()=>document.querySelector('#bots').textContent==='Spar: on');
    await desktop.locator('#tune').click();assert.ok(await desktop.locator('#settings').isVisible());
    await desktop.getByRole('slider',{name:'Walk speed',exact:true}).fill('285');assert.equal(await desktop.getByRole('slider',{name:'Walk speed',exact:true}).inputValue(),'285');
    await desktop.locator('#defaults').click();assert.equal(await desktop.getByRole('slider',{name:'Walk speed',exact:true}).inputValue(),'220');
    await desktop.locator('#close').click();await desktop.locator('#reset').click();
    await desktop.waitForFunction(()=>document.querySelector('#hotbar [data-weapon=sword]').getAttribute('aria-pressed')==='true');
    await desktop.locator('#maps').click();
    await desktop.locator('.map-row').filter({hasText:'Hollow Trail'}).getByRole('button',{name:'Play',exact:true}).click();
    await desktop.waitForFunction(()=>document.querySelector('#status').textContent.includes('Hollow Trail'));
    await desktop.locator('#maps').click();await desktop.locator('#new-map').click();
    assert.ok(await desktop.locator('#level-editor').isVisible());
    await desktop.locator('#editor-name').fill('Browser test map');
    await desktop.locator('#editor-name').press('Tab');
    const edit=desktop.locator('#editor-canvas');
    await edit.click({position:{x:250,y:100}});
    assert.match(await desktop.locator('#editor-feedback').innerText(),/Placed/);
    await desktop.locator('#editor-undo').click();
    assert.match(await desktop.locator('#editor-feedback').innerText(),/Undone/);
    await desktop.locator('#editor-redo').click();
    await desktop.locator('#editor-save').click();
    assert.match(await desktop.locator('#editor-feedback').innerText(),/Saved/);
    await desktop.locator('#editor-play').click();
    await desktop.waitForFunction(()=>document.querySelector('#status').textContent.includes('Browser test map'));
    await desktop.locator('#reset').click();
    await desktop.waitForFunction(()=>document.querySelector('#status').textContent.includes('Browser test map'));
    await desktop.reload();
    await desktop.locator('#maps').click();
    await desktop.locator('.map-row').filter({hasText:'Browser test map'}).getByRole('button',{name:'JSON',exact:true}).click();
    const saved=JSON.parse(await desktop.locator('#map-json').inputValue());assert.equal(saved.platforms.length,2);
    await desktop.locator('#maps-close').click();
    const mobile=await browser.newPage({...devices['iPhone 13'],viewport:{width:844,height:390},screen:{width:844,height:390}});
    mobile.on('pageerror',e=>errors.push(e.message));
    await mobile.goto('http://127.0.0.1:8000/play.html');
    await mobile.waitForFunction(()=>document.querySelector('#canvas').width>300);
    assert.ok(await mobile.locator('#move-stick').isVisible());
    await mobile.locator('#maps').tap();await mobile.locator('#new-map').tap();
    assert.ok(await mobile.locator('#level-editor').isVisible());
    await mobile.locator('#editor-canvas').tap({position:{x:100,y:60}});
    assert.match(await mobile.locator('#editor-feedback').innerText(),/Placed/);
    await mobile.locator('#editor-save').tap();
    assert.match(await mobile.locator('#editor-feedback').innerText(),/Saved/);
    await mobile.screenshot({path:'/tmp/sandbox-editor-mobile.png'});
    await mobile.locator('#editor-play').tap();
    await mobile.waitForFunction(()=>document.querySelector('#status').textContent.includes('New map'));
    await mobile.locator('#maps').tap();await mobile.locator('.map-row').filter({hasText:'Training Grounds'}).getByRole('button',{name:'Play',exact:true}).tap();

    await mobile.locator('#craft').tap();
    await mobile.getByRole('button',{name:'Craft stone platform',exact:true}).tap();
    assert.match(await mobile.locator('#craft-materials').innerText(),/Stone 6/);
    await mobile.getByRole('button',{name:'Build stone platform',exact:true}).tap();
    assert.ok(await mobile.locator('#build-mode').isVisible());
    // Tap the middle of an unobstructed reachable location, then confirm.
    const cb=await mobile.locator('#canvas').boundingBox();
    await mobile.locator('#canvas').tap({position:{x:cb.width*(323/(500*cb.width/cb.height)),y:cb.height*405/500}});
    assert.ok(await mobile.locator('#place-piece').isEnabled());
    await mobile.screenshot({path:'/tmp/sandbox-build-mobile.png'});
    await mobile.locator('#place-piece').tap();
    await mobile.waitForFunction(()=>document.querySelector('#build-status').textContent.includes('×0'));
    await mobile.locator('#cancel-build').tap();
    await mobile.locator('#reset').tap();

    assert.ok(await mobile.locator('[data-action=dive]').isVisible());
    assert.equal(await mobile.locator('[data-action=run],[data-action=attack],[data-action=interact],[data-action=block]').count(),0);
    // Move beyond the dummy, then verify empty-space use does not change spar
    // mode or open the spawn panel. Check both states.
    await mobile.keyboard.down('d');await mobile.waitForTimeout(700);await mobile.keyboard.up('d');
    for(const mode of ['off','on']){
      if(mode==='on')await mobile.locator('#bots').tap();
      await mobile.locator('#aim-stick').tap();await mobile.waitForTimeout(100);
      assert.equal(await mobile.locator('#bots').textContent(),'Spar: '+mode);
      assert.ok(!(await mobile.locator('#spawn-panel').isVisible()));
    }
    await mobile.locator('#bots').tap();
    await mobile.locator('#reset').tap();
    await mobile.locator('#hotbar [data-weapon=pistol]').tap();await mobile.waitForFunction(()=>document.querySelector('#hotbar [data-weapon=pistol]').getAttribute('aria-pressed')==='true');
    assert.equal(await mobile.locator('#hotbar [data-slot]').count(),6);
    assert.match(await mobile.locator('#ammo-label').innerText(),/8 \/ 80/);
    await mobile.locator('#bag').tap();
    assert.ok(await mobile.locator('#inventory-panel').isVisible());
    assert.equal(await mobile.locator('#inventory-grid button').count(),18);
    await mobile.locator('#inventory-grid button').nth(6).tap();
    await mobile.locator('#inventory-grid button').nth(3).tap();
    assert.match(await mobile.locator('#hotbar [data-slot="3"]').getAttribute('aria-label'),/Health potion/);
    await mobile.locator('#inventory-close').tap();
    assert.ok(!(await mobile.locator('#inventory-panel').isVisible()));
    const dock=await mobile.locator('#inventory-dock').boundingBox(),leftStick=await mobile.locator('#move-stick').boundingBox(),rightStick=await mobile.locator('#aim-stick').boundingBox();
    assert.ok(dock.x>=leftStick.x+leftStick.width&&dock.x+dock.width<=rightStick.x,'hotbar stays between joysticks');
    await mobile.screenshot({path:'/tmp/sandbox-mobile.png'});
    const l=await mobile.locator('#move-stick').boundingBox(),r=await mobile.locator('#aim-stick').boundingBox();
    const left={id:1,x:l.x+l.width*.75,y:l.y+l.height*.5},right={id:2,x:r.x+r.width*.75,y:r.y+r.height*.4};
    const client=await mobile.context().newCDPSession(mobile);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[left]});
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[left,right]});
    await mobile.waitForTimeout(200);
    for(const id of ['move-stick','aim-stick']){
      const transform=await mobile.locator('#'+id+' .knob').evaluate(k=>k.style.transform);
      assert.ok(transform.includes('translate'),id+' is engaged');
    }
    assert.equal(await mobile.locator('#aim-stick span').innerText(),'AIMING');
    assert.ok(await mobile.locator('#gun-actions').isVisible());
    const fireBox=await mobile.locator('#fire-gun').boundingBox(),cancelBox=await mobile.locator('#cancel-aim').boundingBox();
    assert.ok(fireBox.y+fireBox.height<=l.y&&cancelBox.y+cancelBox.height<=l.y,'gun actions sit above movement stick');
    assert.ok(fireBox.x+fireBox.width<=cancelBox.x,'fire and cancel do not overlap');
    const f={id:3,x:fireBox.x+fireBox.width/2,y:fireBox.y+fireBox.height/2};
    // A third finger fires without stopping either stick.
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[left,right,f]});
    await mobile.waitForFunction(()=>document.querySelector('#ammo-label').textContent==='7 / 80');
    assert.ok(await mobile.locator('#gun-actions').isVisible());
    await mobile.screenshot({path:'/tmp/sandbox-mobile-aim.png'});
    await mobile.waitForTimeout(450); // normal pistol cooldown before release shot
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await mobile.waitForFunction(()=>document.querySelector('#ammo-label').textContent==='6 / 80');
    for(const id of ['move-stick','aim-stick'])assert.equal(await mobile.locator('#'+id+' .knob').evaluate(k=>k.style.transform),'');
    assert.equal(await mobile.locator('#aim-stick span').innerText(),'AIM');
    assert.ok(!(await mobile.locator('#gun-actions').isVisible()));
    assert.match(await mobile.locator('#ammo-label').innerText(),/6 \/ 80/);
    // Re-engage aiming before testing the explicit Cancel button.
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[right]});
    await mobile.waitForFunction(()=>!document.querySelector('#gun-actions').hidden);
    const c={id:3,x:cancelBox.x+cancelBox.width/2,y:cancelBox.y+cancelBox.height/2};
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[right,c]});
    await mobile.waitForFunction(()=>document.querySelector('#gun-actions').hidden);
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(await mobile.locator('#aim-stick span').innerText(),'AIM');
    assert.match(await mobile.locator('#ammo-label').innerText(),/6 \/ 80/);
    await mobile.locator('#reload').tap();
    await mobile.waitForFunction(()=>document.querySelector('#ammo-label').textContent==='8 / 78');
    await mobile.locator('[data-action=jump]').tap();await mobile.locator('[data-action=jump]').tap();
    assert.equal(await mobile.evaluate(()=>window.getSelection().toString()),'');
    assert.equal(await mobile.evaluate(()=>visualViewport.scale),1);
    // Simulate Safari's portrait/landscape viewport changes and assert that the
    // displayed canvas and its backing store are proportional after each.
    for(const size of [{width:390,height:844},{width:844,height:390}]){
      await mobile.setViewportSize(size);
      await mobile.waitForFunction(()=>{const c=document.querySelector('#canvas'),r=c.getBoundingClientRect();return Math.abs(c.width/c.height-r.width/r.height)<.005});
      assert.equal(await mobile.locator('#move-stick .knob').evaluate(k=>k.style.transform),'');
    }
    await mobile.locator('#tune').tap();assert.ok(await mobile.locator('#settings').isVisible());
    await mobile.locator('#close').tap();assert.ok(!(await mobile.locator('#settings').isVisible()));
    assert.deepEqual(errors,[]);
    console.log('PASS: desktop rendering and keyboard, weapon hotbar, sparring, tuning/reset, mobile layout, simultaneous sticks and third-finger explicit fire, hold/release aim and cancel, double tap, mobile menu; no page errors.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
