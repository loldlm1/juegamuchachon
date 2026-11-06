import { test, expect } from '@playwright/test';
const enabled=process.env.IDENTITY_REVIEW==='1';
if(enabled&&!process.env.BASE_URL)throw new Error('IDENTITY_REVIEW requires BASE_URL');
test.skip(!enabled,'Standalone selected direction compatibility routes');
// The former seed's catalog/gates now live in identity_catalog/86. The complete
// joined-head/material/effect proof lives in identity_culebreo85 and practice.
for(const treatment of ['illustrated','clean','unknown'])test(`retired seed ${treatment} opens the one maintained selected catalog`,async({page})=>{
 await page.goto(`/treatments/?treatment=${treatment}`);
 await expect(page.getByRole('heading',{name:'Tu próxima jugada.',exact:true})).toBeVisible();
 await expect(page.locator('#catalog-preview')).toHaveCount(1);
 await expect(page.locator('#retired-treatment-notice')).toBeVisible({visible:treatment==='clean'});
 await page.getByRole('button',{name:'Ver juego',exact:true}).click();
 await expect(page).toHaveURL(/#culebreo$/);
 await expect(page.getByRole('button',{name:'Practicar',exact:true})).toBeVisible();
});
