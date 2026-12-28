<script>
  import {
    Button,
    Content,
    Header,
    LayoutDirection,
    SidePanel,
    TextInput,
  } from "carbon-components-svelte";

  let open = true;
  let currentStep = 1;
</script>

<LayoutDirection dir="rtl">
  <Header companyName="IBM" platformName="Cloud" />
  <Content>
    <Button on:click={() => (open = true)}>تعديل الخدمة</Button>
  </Content>

  <SidePanel
    bind:open
    resizable
    {currentStep}
    titleText="تعديل الخدمة"
    on:back={() => (currentStep = 0)}
  >
    <TextInput labelText="اسم الخدمة" value="checkout-api" />
    <svelte:fragment slot="actions">
      <Button kind="secondary" on:click={() => (open = false)}>إلغاء</Button>
      <Button on:click={() => (open = false)}>حفظ</Button>
    </svelte:fragment>
  </SidePanel>
</LayoutDirection>
