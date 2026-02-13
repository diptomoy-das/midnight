import { Loading } from "@/components/loading";
import { useEffect, useState } from "react";
import { RefreshCw, PlusCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ModeToggle } from "@/components/mode-toggle";
import { useContractSubscription } from "@/modules/midnight/counter-sdk/hooks/use-contract-subscription";
import { useWallet } from "@/modules/midnight/wallet-widget/hooks/useWallet";

export const Counter = () => {
  const { deployedContractAPI, derivedState, onDeploy, providers, contractDeployment } =
    useContractSubscription();
  const { networkID, status } = useWallet();
  const [deployedAddress, setDeployedAddress] = useState<string | undefined>(
    undefined
  );
  const [appLoading, setAppLoading] = useState(true);
  const [txHash, setTxHash] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (derivedState?.round !== undefined) {
      setAppLoading(false);
    }
  }, [derivedState?.round]);

  // Stop loading if wallet is not connected or after a timeout
  useEffect(() => {
    if (status?.status !== "connected") {
      setAppLoading(false);
      return;
    }

    if (deployedContractAPI) {
      setAppLoading(false);
    } else if (contractDeployment?.status === "failed") {
      setAppLoading(false);
      setError(`Initial join failed: ${contractDeployment.error.message}`);
    } else {
      const timer = setTimeout(() => setAppLoading(false), 8000);
      return () => clearTimeout(timer);
    }
  }, [deployedContractAPI, status?.status, contractDeployment]);

  const deployNew = async () => {
    setError(undefined);
    try {
      const { address } = await onDeploy();
      setDeployedAddress(address);
    } catch (e: any) {
      setError(`Deployment failed: ${e.message || String(e)}`);
    }
  };

  const increment = async () => {
    if (deployedContractAPI) {
      setTxHash(undefined);
      setError(undefined);
      try {
        const hash = await deployedContractAPI.increment();
        setTxHash(hash);
      } catch (e: any) {
        console.error("Increment failed", e);
        const causeMsg = e.cause ? ` (Cause: ${e.cause.message || String(e.cause)})` : '';
        setError(`Transaction failed: ${e.message || String(e)}${causeMsg}`);
      }
    }
  };

  const getExplorerUrl = (hash: string) => {
    if (networkID === 'preview') {
      return `https://explorer.preview.midnight.network/transaction/${hash}`;
    } else if (networkID === 'preprod') {
      return `https://explorer.preprod.midnight.network/transaction/${hash}`;
    }
    // Local explorer (assuming indexer is on 8088)
    return `http://localhost:8088/transaction/${hash}`;
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4 sm:px-6 lg:px-8 text-left">
      {appLoading && <Loading />}
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="text-center md:text-left">
            <h1 className="text-4xl font-bold text-foreground mb-2">Counter Contract</h1>
            <p className="text-xl text-muted-foreground">Interact with the counter smart contract</p>
          </div>
          <div className="hidden md:block">
            <ModeToggle />
          </div>
        </div>

        <Card className="mb-8">
          <CardHeader className="text-center">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <PlusCircle className="w-10 h-10 text-primary" />
            </div>
            <CardTitle className="text-2xl">Counter Contract</CardTitle>
            <CardDescription className="max-w-md mx-auto">
              Deploy and interact with a simple counter smart contract
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={deployNew} className="gap-2">
                  <PlusCircle className="w-5 h-5" />
                  <span>Deploy New Contract</span>
                </Button>
              </div>

              {deployedAddress && (
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm font-medium text-muted-foreground mb-1">Deployed Contract</p>
                  <p className="text-sm font-mono break-all">{deployedAddress}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
                <Card>
                  <CardContent className="pt-6 text-left">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Counter Value</p>
                    <p className="text-2xl font-bold">{derivedState?.round?.toString() || '0'}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6 text-left">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Private Data</p>
                    <p className="text-2xl font-bold">{derivedState?.privateState.privateCounter?.toString() || '0'}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6 text-left">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Wallet Status</p>
                    <p className="text-sm font-bold capitalize">{status?.status || 'disconnected'}</p>
                    {status?.status === 'connected' && (
                      <p className="text-[10px] font-mono text-muted-foreground mt-1">
                        Network: {networkID}
                      </p>
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6 text-left">
                    <p className="text-sm font-medium text-muted-foreground mb-1">Contract Address</p>
                    <p className="text-sm font-mono break-all">{deployedContractAPI?.deployedContractAddress || 'Not joined'}</p>
                  </CardContent>
                </Card>
              </div>

              {status?.status !== 'connected' && (
                <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-left">
                  <p className="text-sm font-medium text-yellow-600 dark:text-yellow-500">Wallet Connection Required</p>
                  <p className="text-sm text-muted-foreground">Please connect your Midnight Lace wallet using the button in the top right.</p>
                </div>
              )}

              {error && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-left">
                  <p className="text-sm font-medium text-destructive mb-1">Error</p>
                  <p className="text-sm text-destructive/80 break-words">{error}</p>
                  <Button 
                    variant="link" 
                    className="p-0 h-auto text-xs text-destructive mt-2" 
                    onClick={() => setError(undefined)}
                  >
                    Clear error
                  </Button>
                </div>
              )}

              {txHash && (
                <Card className="border-primary/50 bg-primary/5">
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start">
                      <div className="text-left">
                        <p className="text-sm font-medium text-primary mb-1">Last Transaction Success</p>
                        <p className="text-xs font-mono break-all text-muted-foreground">{txHash}</p>
                      </div>
                      <Button variant="outline" size="sm" asChild className="shrink-0 ml-4">
                        <a href={getExplorerUrl(txHash)} target="_blank" rel="noopener noreferrer" className="gap-2">
                          <ExternalLink className="w-3 h-3" />
                          <span>View on Explorer</span>
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="flex justify-center mt-6">
                <Button
                  onClick={increment}
                  disabled={!deployedContractAPI}
                  variant={deployedContractAPI ? "default" : "secondary"}
                  className="gap-2"
                >
                  <RefreshCw className="w-5 h-5" />
                  <span>Increment Counter</span>
                </Button>
              </div>

              {providers?.flowMessage && (
                <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-left">
                  <p className="text-sm font-medium text-blue-600 dark:text-blue-400">{providers.flowMessage}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
