import { Suspense } from 'react';

// mantine
import { Center, Loader } from '@mantine/core';

// styles
import classes from './PageManager.module.css';

// redux
import { activePage } from '../store/layout.selectors';
import { useAppSelector } from '@/app/reduxHooks';

// config
import { pageContentById } from '../pages';

const PageManager = () => {
  const activePageId = useAppSelector(activePage);
  const previewFeaturesEnabled = useAppSelector(
    (state) => state.settings.value?.general.previewFeaturesEnabled ?? false,
  );
  const pageId = (activePageId === 'dashboard' && !previewFeaturesEnabled)
    ? 'create-budget'
    : activePageId;
  const PageContent = pageContentById[pageId];

  return (
    <main className={classes.main}>
      <Suspense fallback={<Center w="100%" h="100%"><Loader /></Center>}>
        <PageContent />
      </Suspense>
    </main>
  )
}

export default PageManager;