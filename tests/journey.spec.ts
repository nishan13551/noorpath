import { expect,test } from '@playwright/test';
test('guest can discover a chapter, learn a word, bookmark and return',async({page})=>{
 await page.goto('/');await page.getByRole('link',{name:'সূরা পড়ুন',exact:true}).click();
 await expect(page.locator('.ayah')).toHaveCount(7);
 await page.getByRole('button',{name:'বাংলা উচ্চারণ'}).click();
 await expect(page.locator('#a1')).toContainText('বিছমিল্লাহির');
 await page.locator('#a1 .ayah-text button').nth(2).click();
 const sheet=page.getByRole('dialog');await expect(sheet).toContainText('ر ح م');
 await sheet.getByRole('button',{name:'সংরক্ষণ করুন'}).click();await sheet.getByRole('button',{name:'শিখেছি'}).click();
 await page.keyboard.press('Escape');
 await page.locator('#a1').getByRole('button',{name:'বুকমার্ক করুন'}).click();
 await page.goto('/saved');await expect(page.locator('.saved-row')).toHaveCount(1);
 await page.getByRole('button',{name:/সংরক্ষিত শব্দ/}).click();await expect(page.locator('.saved-row')).toContainText('পরম করুণাময়');
 await page.reload();await page.getByRole('button',{name:/শেখা শব্দ/}).click();await expect(page.locator('.saved-row')).toHaveCount(1);
});
test('small screen search and a complete vocabulary quiz',async({page})=>{
 await page.setViewportSize({width:375,height:812});await page.goto('/quran');
 await page.getByRole('searchbox',{name:'সূরা খুঁজুন'}).fill('১১২');await expect(page.locator('.surah-card')).toHaveCount(1);
 await page.getByRole('navigation').getByRole('link',{name:'শিখুন'}).click();
 await expect(page.locator('.practice-pron strong')).toHaveText(/\p{Script=Bengali}/u);
 await expect(page.locator('.practice-spelling bdi')).toHaveText(/\p{Script=Latin}/u);
 await page.getByRole('button',{name:'দিক বদলান'}).click();
 await expect(page.locator('.practice-pron')).toHaveCount(0);
 await page.getByRole('button',{name:'উত্তর দেখুন'}).click();
 await expect(page.locator('.practice-pron strong')).toHaveText(/\p{Script=Bengali}/u);
 await page.getByRole('button',{name:'ছোট কুইজ'}).click();
 for(let i=0;i<5;i++){
  await page.locator('.practice-options button').first().click();
  await expect(page.locator('.practice-pron strong')).toHaveText(/\p{Script=Bengali}/u);
  await page.locator('.practice-next').click();
 }
 await expect(page.getByRole('heading',{name:'আজকের অনুশীলন শেষ!'})).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('noor:guest')!).attempts)).toBe(5);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('reciter list offers Yasser Al-Dossary in reader and profile',async({page})=>{
 await page.goto('/surah/1');
 const reciter=page.getByRole('combobox',{name:'কারি নির্বাচন'});
 await expect(reciter.locator('option').filter({hasText:'Yasser Al-Dossary'})).toHaveCount(1);
 await reciter.selectOption({label:'ইয়াসার আল-দোসসারি (Yasser Al-Dossary)'});
 await expect(page.getByRole('button',{name:'সূরা শুনুন'})).toBeEnabled();
 await page.getByRole('link',{name:'প্রোফাইল',exact:true}).click();
 await expect(page).toHaveURL(/\/profile$/);
 await expect(reciter).toHaveValue('8');
 await page.reload();
 await expect(reciter).toHaveValue('8');
});
