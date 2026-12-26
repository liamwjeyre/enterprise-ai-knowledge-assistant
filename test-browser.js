'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});try{
 const page=await browser.newPage({viewport:{width:1440,height:950},acceptDownloads:true});const errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
 await page.getByRole('heading',{name:'Evidence-grounded answer'}).waitFor();assert(await page.getByRole('button',{name:'[KB-101:401-token]'}).isVisible());
 await page.getByRole('button',{name:'Duplicate payment',exact:true}).click();assert(await page.getByText('Duplicate payment investigation',{exact:true}).first().isVisible());
 await page.getByRole('combobox',{name:'Source area'}).selectOption('Integrations');await page.getByRole('heading',{name:'Review required'}).waitFor();
 await page.getByRole('button',{name:'Injection test'}).click();assert(await page.getByText('Query blocked',{exact:true}).isVisible());
 await page.getByRole('button',{name:'SSO sign-in',exact:true}).click();await page.getByRole('button',{name:'[KB-102:sso]'}).click();assert(await page.getByRole('button',{name:'Open document'}).isVisible());await page.getByRole('button',{name:'Open document'}).click();
 await page.locator('#libstatus').selectOption('Archived');assert(await page.getByText('Excluded from the retrieval index',{exact:false}).isVisible());
 await page.getByRole('button',{name:'Evaluation',exact:true}).click();assert(await page.getByText('16/16 fixture outcomes matched',{exact:true}).isVisible());const d=page.waitForEvent('download');await page.getByRole('button',{name:'Export evaluation CSV'}).click();assert.equal((await d).suggestedFilename(),'fictional-retrieval-evaluation.csv');
 await page.getByRole('button',{name:'Architecture & controls'}).click();assert(await page.getByRole('heading',{name:'Run the optional local Claude integration'}).isVisible());
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Ask knowledge'}).click();assert(await page.getByRole('heading',{name:'Find answers you can trace.'}).isVisible());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));assert.deepEqual(errors,[]);console.log('PASS: browser search, scope gate, blocked question, source navigation, evaluation export, architecture and mobile width.');
 } finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
