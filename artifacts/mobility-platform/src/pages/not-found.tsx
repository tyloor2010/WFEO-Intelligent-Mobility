import { useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { AlertCircle } from 'lucide-react';
import { applyPageSeo } from '@/seo';

export default function NotFound() {
  useEffect(() => {
    applyPageSeo({
      title: 'Page not found | WFEO Intelligent Mobility',
      description: 'The requested WFEO Intelligent Mobility page could not be found.',
      noIndex: true,
    });
  }, []);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h1 className="text-2xl font-bold text-gray-900">
              404 Page Not Found
            </h1>
          </div>

          <p className="mt-4 text-sm text-gray-600">
            The page may have moved or no longer exists.
          </p>
          <a className="mt-4 inline-flex text-sm font-medium text-gray-900 underline underline-offset-4" href="/">
            Return to the homepage
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
