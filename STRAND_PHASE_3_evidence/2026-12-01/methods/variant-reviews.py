from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'src/components/reviews/Reviews.jsx'
text=p.read_text(encoding='utf8')
start=text.index('// Google')
end=text.index('const GOOGLE_LIST',start)
text=text[:start]+'''// Preserve the reading position if the reader has already scrolled past a review list that gets replaced.
function useKeepPlace(ref, content, previousHeight) {
  useLayoutEffect(() => {
    const section = ref.current?.closest('section');
    if (!section || !content || !previousHeight.current) return;
    const { height, bottom } = section.getBoundingClientRect();
    const delta = height - previousHeight.current;
    previousHeight.current = 0;
    if (delta && bottom - delta < headerHeight() + 2) window.scrollBy(0, delta);
  }, [ref, content, previousHeight]);
}
''' + text[end:]
text=text.replace('  const google = useGoogleReviews(rootRef);\n  useKeepPlace(rootRef, google);','  const reviewHeight = useRef(0);\n  const google = useGoogleReviews(rootRef, reviewHeight);\n  useKeepPlace(rootRef, google, reviewHeight);')
p.write_text(text,encoding='utf8')
p=root/'src/components/reviews/useGoogleReviews.js'
text=p.read_text(encoding='utf8').replace('function useGoogleReviews(ref)', 'function useGoogleReviews(ref, previousHeight)')
text=text.replace('            if (alive && result) setReviews(result);','''            if (!alive || !result) return;
            // Read the old height just before replacing the content, off the startup path.
            previousHeight.current = element.closest('section')?.getBoundingClientRect().height ?? 0;
            setReviews(result);''')
text=text.replace('  }, [ref]);','  }, [ref, previousHeight]);')
p.write_text(text,encoding='utf8')
